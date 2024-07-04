using BillingApp.Domain.Entities;
using System;

namespace BillingApp.Domain.Repositories.Interfaces
{
    public interface IProductRepository : IGenericRepository<Product, long?>
    {
    }
}
