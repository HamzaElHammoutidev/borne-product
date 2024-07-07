import { IInvoice } from 'app/shared/model/invoice.model';

export interface ICustomer {
  id?: number;
  name?: string;
  email?: string;
  phoneNumber?: string | null;
  address?: string | null;
  invoices?: IInvoice[] | null;
}

export const defaultValue: Readonly<ICustomer> = {};
