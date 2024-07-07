using BillingApi.Domain.Entities;
using System;

namespace BillingApi.Domain.Repositories.Interfaces
{
    public interface IInvoiceRepository : IGenericRepository<Invoice, long?>
    {
    }
}
