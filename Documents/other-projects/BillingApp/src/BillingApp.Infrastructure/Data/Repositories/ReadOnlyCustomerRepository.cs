using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using JHipsterNet.Core.Pagination;
using JHipsterNet.Core.Pagination.Extensions;
using BillingApp.Domain.Entities;
using BillingApp.Domain.Repositories.Interfaces;
using BillingApp.Infrastructure.Data.Extensions;

namespace BillingApp.Infrastructure.Data.Repositories
{
    public class ReadOnlyCustomerRepository : ReadOnlyGenericRepository<Customer, long?>, IReadOnlyCustomerRepository
    {
        public ReadOnlyCustomerRepository(IUnitOfWork context) : base(context)
        {
        }
    }
}
