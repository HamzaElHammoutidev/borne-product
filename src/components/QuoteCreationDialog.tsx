import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Plus } from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from '@/components/ui/button';
import QuoteForm from '@/components/QuoteForm';
import { useQuote } from '@/context/QuoteContext';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/context/TranslationContext';

interface QuoteCreationDialogProps {
  trigger?: React.ReactNode;
  onComplete?: () => void;
}

const QuoteCreationDialog: React.FC<QuoteCreationDialogProps> = ({ 
  trigger, 
  onComplete 
}) => {
  const [open, setOpen] = useState(false);
  const { addQuote } = useQuote();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();

  const handleSave = async (quoteData: any) => {
    if (!quoteData) {
      setOpen(false);
      return;
    }

    try {
      const quoteId = await addQuote({
        ...quoteData,
        number: "TEMP", // Will be replaced by the server
        date: quoteData.date,
        validUntil: quoteData.validUntil,
        status: quoteData.status || "draft",
      });

      toast({
        title: t("quote.created"),
        description: t("quote.createdSuccess"),
      });

      setOpen(false);
      
      if (onComplete) {
        onComplete();
      } else {
        navigate(`/quotes/${quoteId}`);
      }
    } catch (error) {
      console.error('Error creating quote:', error);
      toast({
        variant: "destructive",
        title: t("error"),
        description: t("quote.creationError"),
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            {t("quotes.newQuote")}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[900px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t("quote.createFromQuote")}</DialogTitle>
          <DialogDescription>
            {t("quote.chooseDueDate")}
          </DialogDescription>
        </DialogHeader>
        <QuoteForm 
          isDialogMode={true}
          onSave={handleSave}
        />
      </DialogContent>
    </Dialog>
  );
};

export default QuoteCreationDialog; 