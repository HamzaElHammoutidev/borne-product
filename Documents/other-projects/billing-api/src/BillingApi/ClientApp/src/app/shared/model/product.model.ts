import { IInvoice } from 'app/shared/model/invoice.model';

export interface IProduct {
  id?: number;
  name?: string;
  description?: string | null;
  price?: number;
  invoice?: IInvoice | null;
}

export const defaultValue: Readonly<IProduct> = {};
