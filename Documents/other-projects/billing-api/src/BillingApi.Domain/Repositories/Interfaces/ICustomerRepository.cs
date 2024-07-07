using BillingApi.Domain.Entities;
using System;

namespace BillingApi.Domain.Repositories.Interfaces
{
    public interface ICustomerRepository : IGenericRepository<Customer, long?>
    {
    }
}
