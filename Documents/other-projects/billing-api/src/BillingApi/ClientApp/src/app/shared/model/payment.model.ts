import dayjs from 'dayjs';
import { IInvoice } from 'app/shared/model/invoice.model';
import { PaymentMethod } from 'app/shared/model/enumerations/payment-method.model';

export interface IPayment {
  id?: number;
  paymentDate?: dayjs.Dayjs;
  amount?: number;
  paymentMethod?: keyof typeof PaymentMethod;
  invoice?: IInvoice | null;
}

export const defaultValue: Readonly<IPayment> = {};
