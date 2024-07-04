
using System;
using BillingApp.Domain.Entities;

namespace BillingApp.Domain.Repositories.Interfaces
{

    public interface IReadOnlyCustomerRepository : IReadOnlyGenericRepository<Customer, long?>
    {
    }

}
