
import React, { useState } from 'react';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useInvoice } from '@/context/InvoiceContext';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormItem } from "@/components/ui/form";

interface AdvancePaymentDialogProps {
  invoiceId: string;
  invoiceTotal: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const AdvancePaymentDialog: React.FC<AdvancePaymentDialogProps> = ({
  invoiceId,
  invoiceTotal,
  open,
  onOpenChange,
  onSuccess
}) => {
  const { addAdvancePayment } = useInvoice();
  const { toast } = useToast();
  
  const [paymentType, setPaymentType] = useState<'amount' | 'percent'>('amount');
  const [amount, setAmount] = useState<number | ''>('');
  const [percent, setPercent] = useState<number | ''>('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      
      if (paymentType === 'amount' && amount === '') {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Veuillez saisir un montant",
        });
        return;
      }
      
      if (paymentType === 'percent' && percent === '') {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Veuillez saisir un pourcentage",
        });
        return;
      }
      
      if (paymentType === 'amount' && typeof amount === 'number' && amount > invoiceTotal) {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Le montant de l'avance ne peut pas être supérieur au montant total de la facture",
        });
        return;
      }
      
      if (paymentType === 'percent' && typeof percent === 'number' && (percent <= 0 || percent > 100)) {
        toast({
          variant: "destructive",
          title: "Erreur",
          description: "Le pourcentage doit être compris entre 1 et 100",
        });
        return;
      }
      
      // Prepare payment data based on the payment type
      const paymentData = paymentType === 'amount' 
        ? { amount: Number(amount) } 
        : { percent: Number(percent) };
      
      await addAdvancePayment(invoiceId, paymentData);
      
      // Reset form
      setAmount('');
      setPercent('');
      
      // Close dialog
      onOpenChange(false);
      
      // Call success callback if provided
      if (onSuccess) {
        onSuccess();
      }
      
    } catch (error) {
      console.error('Error registering advance payment:', error);
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible d'enregistrer l'avance",
      });
    } finally {
      setLoading(false);
    }
  };

  // Calculate the amount based on percentage
  const getAmountFromPercent = (percentValue: number): number => {
    return (percentValue / 100) * invoiceTotal;
  };

  // Calculate the percentage based on amount
  const getPercentFromAmount = (amountValue: number): number => {
    return (amountValue / invoiceTotal) * 100;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
    }).format(amount);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Enregistrer une avance</DialogTitle>
            <DialogDescription>
              Renseignez le montant ou le pourcentage de l'avance reçue pour cette facture.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <RadioGroup
              value={paymentType}
              onValueChange={(value) => setPaymentType(value as 'amount' | 'percent')}
              className="grid grid-cols-2 gap-4"
            >
              <FormItem>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="amount" id="amount" />
                  <Label htmlFor="amount">Montant</Label>
                </div>
              </FormItem>
              <FormItem>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="percent" id="percent" />
                  <Label htmlFor="percent">Pourcentage</Label>
                </div>
              </FormItem>
            </RadioGroup>
            
            {paymentType === 'amount' ? (
              <div className="grid gap-2">
                <Label htmlFor="advance-amount">Montant de l'avance</Label>
                <Input
                  id="advance-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={amount}
                  onChange={(e) => {
                    const value = e.target.value === '' ? '' : Number(e.target.value);
                    setAmount(value);
                    if (typeof value === 'number' && value > 0) {
                      setPercent(Math.round(getPercentFromAmount(value) * 100) / 100);
                    } else {
                      setPercent('');
                    }
                  }}
                  placeholder="Montant"
                />
                {typeof amount === 'number' && amount > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Correspond à {percent}% du total de la facture.
                  </p>
                )}
              </div>
            ) : (
              <div className="grid gap-2">
                <Label htmlFor="advance-percent">Pourcentage de l'avance</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="advance-percent"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={percent}
                    onChange={(e) => {
                      const value = e.target.value === '' ? '' : Number(e.target.value);
                      setPercent(value);
                      if (typeof value === 'number' && value > 0) {
                        setAmount(Math.round(getAmountFromPercent(value) * 100) / 100);
                      } else {
                        setAmount('');
                      }
                    }}
                    placeholder="Pourcentage"
                  />
                  <span>%</span>
                </div>
                {typeof percent === 'number' && percent > 0 && (
                  <p className="text-sm text-muted-foreground">
                    Correspond à {formatCurrency(Number(amount))}
                  </p>
                )}
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Enregistrement..." : "Enregistrer l'avance"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default AdvancePaymentDialog;
