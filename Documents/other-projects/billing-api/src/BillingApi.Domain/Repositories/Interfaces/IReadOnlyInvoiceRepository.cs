
using System;
using BillingApi.Domain.Entities;

namespace BillingApi.Domain.Repositories.Interfaces
{

    public interface IReadOnlyInvoiceRepository : IReadOnlyGenericRepository<Invoice, long?>
    {
    }

}
