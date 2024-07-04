
using System;
using BillingApp.Domain.Entities;

namespace BillingApp.Domain.Repositories.Interfaces
{

    public interface IReadOnlyInvoiceRepository : IReadOnlyGenericRepository<Invoice, long?>
    {
    }

}
