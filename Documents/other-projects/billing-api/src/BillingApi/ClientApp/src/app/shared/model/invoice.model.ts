import dayjs from 'dayjs';
import { IPayment } from 'app/shared/model/payment.model';
import { IProduct } from 'app/shared/model/product.model';
import { ICustomer } from 'app/shared/model/customer.model';
import { InvoiceStatus } from 'app/shared/model/enumerations/invoice-status.model';

export interface IInvoice {
  id?: number;
  invoiceNumber?: string;
  invoiceDate?: dayjs.Dayjs;
  dueDate?: dayjs.Dayjs | null;
  totalAmount?: number;
  status?: keyof typeof InvoiceStatus;
  payments?: IPayment[] | null;
  products?: IProduct[] | null;
  customer?: ICustomer | null;
}

export const defaultValue: Readonly<IInvoice> = {};
