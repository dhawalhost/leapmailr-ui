import spec from '@/lib/openapi.json';

interface Schema { type?: string; description?: string; enum?: string[]; default?: unknown; maximum?: number; items?: Ref & Schema; properties?: Record<string, Ref & Schema>; required?: string[] }
interface Ref { $ref?: string }
interface Body { content?: Record<string, { schema?: Ref & Schema; example?: unknown }> }
interface Parameter extends Ref { name: string; in: 'path' | 'query' | 'header'; required?: boolean; description?: string; schema?: Schema }
interface Operation {
  tags: string[]; operationId: string; summary: string; description?: string; security?: unknown[]; 'x-key'?: string;
  parameters?: Parameter[]; requestBody?: Body; responses: Record<string, Ref & Body & { description: string }>;
}

export interface Field { name: string; type: string; required: boolean; description: string; children?: Field[] }
export interface Call {
  id: string; method: string; path: string; summary: string; description?: string;
  /** Which API key it needs. */
  key: 'none' | 'send' | 'full';
  parameters: Field[]; body: Field[];
  request?: string; answer?: string; answerStatus: string;
  errors: { status: string; text: string }[];
}

/** Follows a reference to another part of the description. */
function resolve<T extends Ref>(value: T): T {
  if (!value.$ref) return value;
  return value.$ref.slice(2).split('/').reduce<unknown>((at, key) => (at as Record<string, unknown>)[key], spec) as T;
}

const sentence = (text: string) => (/[.:]$/.test(text) ? text : `${text}.`);

function describe({ description, enum: options, default: usual, maximum }: Schema) {
  return [description && sentence(description), options && `One of ${options.join(', ')}.`, usual !== undefined && `${String(usual)} by default.`, maximum && `At most ${maximum.toLocaleString('en')}.`]
    .filter(Boolean).join(' ');
}

const typeOf = (schema: Schema): string => (schema.type === 'array' ? `list of ${typeOf(resolve(schema.items ?? {}))}s` : schema.type ?? 'any');

function fields(ref: Ref & Schema): Field[] {
  const schema = resolve(ref);
  return Object.entries(schema.properties ?? {}).map(([name, value]) => {
    const own = resolve(value);
    const nested = own.type === 'array' && own.items?.$ref ? fields(own.items) : undefined;
    return { name, type: typeOf(own), required: Boolean(schema.required?.includes(name)), description: describe(own), children: nested };
  });
}

const json = (value: unknown) => (value === undefined ? undefined : JSON.stringify(value, null, 2));

function toCall(method: string, path: string, op: Operation): Call {
  const responses = Object.entries(op.responses).map(([status, r]) => [status, resolve(r)] as const);
  const [answerStatus, answer] = responses.find(([status]) => status < '300')!;
  const body = op.requestBody?.content?.['application/json'];
  return {
    id: op.operationId, method: method.toUpperCase(), path, summary: op.summary, description: op.description,
    key: op.security?.length === 0 ? 'none' : op['x-key'] === 'send' ? 'send' : 'full',
    parameters: (op.parameters ?? []).map(resolve).filter((p) => p.in !== 'path' || p.description).map((p) => (
      { name: p.name, type: p.in === 'query' ? p.schema?.type ?? 'string' : p.in, required: Boolean(p.required), description: describe({ ...p.schema, description: p.description }) })),
    body: body?.schema ? fields(body.schema) : [],
    request: json(body?.example),
    answer: json(answer.content?.['application/json']?.example),
    answerStatus,
    errors: responses.filter(([status]) => status >= '400').map(([status, r]) => ({ status, text: r.description })),
  };
}

const all = Object.entries(spec.paths).flatMap(([path, methods]) => (
  Object.entries(methods).map(([method, op]) => ({ tag: (op as unknown as Operation).tags[0], call: toCall(method, path, op as unknown as Operation) }))));

/** Every public call, in the order of the description. */
export const groups = spec.tags.map((tag) => ({
  name: tag.name,
  id: tag.name.toLowerCase().replace(/ /g, '-'),
  description: 'description' in tag ? tag.description : undefined,
  calls: all.filter((c) => c.tag === tag.name).map((c) => c.call),
}));
