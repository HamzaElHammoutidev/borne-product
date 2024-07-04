using BillingApp.Domain.Entities;
using System;

namespace BillingApp.Domain.Repositories.Interfaces
{
    public interface IPaymentRepository : IGenericRepository<Payment, long?>
    {
    }
}
