using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using BillingApp.Client.Models;

namespace BillingApp.Client.Services.EntityServices.Invoice
{
    public interface IInvoiceService
    {
        public Task<IList<InvoiceModel>> GetAll();

        public Task<InvoiceModel> Get(string id);

        public Task Add(InvoiceModel model);

        Task Update(InvoiceModel model);

        Task Delete(string id);
    }
}
