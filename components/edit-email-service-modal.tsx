'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { emailServiceAPI, getAPIErrorMessage } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { X, Save } from 'lucide-react';

interface EmailService {
  id: string;
  name: string;
  provider: string;
  from_email: string;
  from_name: string;
  reply_to_email?: string;
  is_default: boolean;
  status: string;
  failover_priority: number;
  max_per_second: number;
  webhook_url?: string;
}

interface EditEmailServiceModalProps {
  open: boolean;
  service: EmailService | null;
  onClose: () => void;
  onSuccess: () => void;
}

export function EditEmailServiceModal({ open, service, onClose, onSuccess }: EditEmailServiceModalProps) {
  const [serviceName, setServiceName] = useState('');
  const [fromEmail, setFromEmail] = useState('');
  const [fromName, setFromName] = useState('');
  const [replyToEmail, setReplyToEmail] = useState('');
  const [failoverPriority, setFailoverPriority] = useState('0');
  const [maxPerSecond, setMaxPerSecond] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (open && service) {
      setServiceName(service.name);
      setFromEmail(service.from_email);
      setFromName(service.from_name || '');
      setReplyToEmail(service.reply_to_email || '');
      setFailoverPriority(String(service.failover_priority ?? 0));
      setMaxPerSecond(service.max_per_second ? String(service.max_per_second) : '');
    }
  }, [open, service]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!service) return;

    setLoading(true);
    try {
      await emailServiceAPI.update(service.id, {
        name: serviceName,
        from_email: fromEmail,
        from_name: fromName,
        reply_to_email: replyToEmail || undefined,
        failover_priority: Number(failoverPriority),
        max_per_second: Number(maxPerSecond) || 0,
      });

      toast({
        title: 'Success',
        description: 'Email service updated successfully',
      });
      onSuccess();
      onClose();
    } catch (error) {
      toast({
        title: 'Error',
        description: getAPIErrorMessage(error, 'Failed to update email service'),
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (!open || !service) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="bg-card/95 text-foreground rounded-2xl shadow-xl border border-border/70 max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col backdrop-blur-xl"
        >
          <div className="p-6 border-b border-border/70 shrink-0">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-foreground">
                  Edit Email Service
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Update service name and sender information
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={onClose}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div className="p-6 space-y-6 overflow-y-auto flex-1">
            {/* Provider Info (Read-only) */}
            <div className="p-4 bg-accent/20 rounded-lg border border-border/70">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Provider</p>
                  <p className="font-semibold text-foreground capitalize">
                    {service.provider}
                  </p>
                </div>
                <div className="text-xs text-muted-foreground">
                  To change SMTP credentials, delete and recreate the service
                </div>
              </div>
            </div>

            {/* Service Name */}
            <div>
              <Label htmlFor="serviceName" className="text-foreground">
                Service Name
                <span className="text-destructive ml-1">*</span>
              </Label>
              <Input
                id="serviceName"
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                placeholder="My Email Service"
                required
              />
            </div>

            {/* Sender Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground">
                Sender Information
              </h3>
              
              <div>
                <Label htmlFor="fromEmail">
                  From Email Address
                  <span className="text-destructive ml-1">*</span>
                </Label>
                <Input
                  id="fromEmail"
                  type="email"
                  value={fromEmail}
                  onChange={(e) => setFromEmail(e.target.value)}
                  placeholder="noreply@yourdomain.com"
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">
                  This is the email address recipients will see
                </p>
              </div>

              <div>
                <Label htmlFor="fromName">From Name</Label>
                <Input
                  id="fromName"
                  type="text"
                  value={fromName}
                  onChange={(e) => setFromName(e.target.value)}
                  placeholder="Your Company Name"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  The friendly name shown to recipients
                </p>
              </div>

              <div>
                <Label htmlFor="replyToEmail">Reply-To Email (optional)</Label>
                <Input
                  id="replyToEmail"
                  type="email"
                  value={replyToEmail}
                  onChange={(e) => setReplyToEmail(e.target.value)}
                  placeholder="support@yourdomain.com"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Where replies should be sent
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-foreground">Delivery</h3>
              <div>
                <Label htmlFor="failover">Use as a backup</Label>
                <select
                  id="failover"
                  value={failoverPriority}
                  onChange={(e) => setFailoverPriority(e.target.value)}
                  className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="0">No</option>
                  <option value="1">Yes, try this one first</option>
                  <option value="2">Yes, try this one second</option>
                  <option value="3">Yes, try this one third</option>
                </select>
                <p className="text-xs text-muted-foreground mt-1">
                  When another service in this project can&apos;t accept an email, it is sent through this one, using the sender address above.
                </p>
              </div>
              <div>
                <Label htmlFor="maxPerSecond">Emails per second</Label>
                <Input id="maxPerSecond" type="number" min={1} max={1000} value={maxPerSecond} placeholder="10"
                  onChange={(e) => setMaxPerSecond(e.target.value)} />
                <p className="text-xs text-muted-foreground mt-1">Set this to your provider&apos;s limit, so it doesn&apos;t refuse mail.</p>
              </div>
              {service.webhook_url && (
                <div>
                  <Label htmlFor="webhook">Webhook URL</Label>
                  <Input id="webhook" readOnly value={service.webhook_url} onFocus={(e) => e.target.select()} className="font-mono text-xs" />
                  <p className="text-xs text-muted-foreground mt-1">
                    Add this in your provider&apos;s settings to record deliveries, bounces and complaints. Keep it secret.
                  </p>
                </div>
              )}
            </div>
            </div>

            {/* Actions */}
            <div className="p-6 pt-4 border-t border-border/70 shrink-0">
              <div className="flex gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onClose}
                  className="flex-1"
                  disabled={loading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Changes
                    </>
                  )}
                </Button>
              </div>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
