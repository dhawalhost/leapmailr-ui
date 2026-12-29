# leapmailr-ui Helm chart

A reusable Helm chart that deploys one or more workloads from a `workloads` map.

## Install

```bash
helm upgrade --install leapmailr-ui ./charts \
  --namespace leapmailr --create-namespace
```

## Private images

If the image on `ghcr.io` is private, give the cluster a GitHub token with the `read:packages` scope:

```bash
kubectl create secret docker-registry ghcr -n leapmailr \
  --docker-server=ghcr.io --docker-username=YOUR_GITHUB_NAME --docker-password=YOUR_TOKEN
helm upgrade --install leapmailr-ui ./charts -n leapmailr \
  --set 'global.imagePullSecrets[0].name=ghcr'
```

## Values model

- `workloads.<name>` defines one component.
- Each workload creates a `Deployment` and (optionally) a `Service` and `Ingress`.

Common keys per workload:
- `enabled`
- `replicas`
- `image.repository`, `image.tag`, `image.pullPolicy`
- `containerPort`
- `service.enabled`, `service.type`, `service.port`
- `ingress.enabled`, `ingress.className`, `ingress.annotations`, `ingress.hosts`, `ingress.tls`
- `env` (map) merged with `global.env`
- `envFrom` appended with `global.envFrom`
- `resources`, `livenessProbe`, `readinessProbe`

This chart deploys the leapmailr-ui frontend workload.

## FQDN / Ingress hosts

Set hostnames per workload using `workloads.<name>.ingress.hosts`.

Example:

```yaml
workloads:
  frontend:
    ingress:
      enabled: true
      hosts:
        - host: leapmailr.example.com
          paths:
            - path: /
              pathType: Prefix
              servicePort: 3000
```

In this repo, deploy-time configuration lives in `charts/values.yaml`.
