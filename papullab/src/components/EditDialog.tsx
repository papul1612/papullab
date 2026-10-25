import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { motion } from 'framer-motion';

interface EditField {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  options?: { value: string; label: string }[];
}

interface EditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  fields: EditField[];
  initialValues: Record<string, string>;
  onSave: (values: Record<string, string>) => void;
}

const EditDialog = ({ open, onOpenChange, title, fields, initialValues, onSave }: EditDialogProps) => {
  const [values, setValues] = useState<Record<string, string>>(initialValues);

  useEffect(() => {
    setValues(initialValues);
  }, [initialValues]);

  const handleSave = () => {
    onSave(values);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-panel-strong border-primary/20 neon-glow max-h-[85vh] flex flex-col overflow-hidden">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="text-foreground neon-text">{title}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2 overflow-y-auto scrollbar-thin scrollbar-thumb-neon-cyan/30 scrollbar-track-transparent flex-1 pr-2">
          {fields.map((field) => (
            <div key={field.key}>
              <label className="text-xs text-muted-foreground font-medium mb-1.5 block">{field.label}</label>
              {field.type === 'textarea' ? (
                <textarea
                  value={values[field.key] || ''}
                  onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
                  className="w-full bg-muted/20 border border-glass-border rounded-lg p-3 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:border-primary/50 transition-colors"
                  rows={3}
                />
              ) : field.type === 'select' ? (
                <select
                  value={values[field.key] || ''}
                  onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
                  className="w-full bg-muted/20 border border-glass-border rounded-lg p-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors"
                >
                  {field.options?.map((opt) => (
                    <option key={opt.value} value={opt.value} className="bg-card text-foreground">{opt.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  value={values[field.key] || ''}
                  onChange={(e) => setValues({ ...values, [field.key]: e.target.value })}
                  className="w-full bg-muted/20 border border-glass-border rounded-lg p-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 transition-colors"
                />
              )}
            </div>
          ))}
        </div>
        <DialogFooter className="flex-shrink-0 pt-2 border-t border-glass-border">
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 bg-muted/30 border border-glass-border rounded-lg text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            Cancel
          </motion.button>
          <motion.button
            type="button"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleSave}
            className="px-4 py-2 bg-primary/15 border border-primary/30 rounded-lg text-sm text-primary font-medium hover:bg-primary/25 transition-colors"
          >
            Save Changes
          </motion.button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default EditDialog;
