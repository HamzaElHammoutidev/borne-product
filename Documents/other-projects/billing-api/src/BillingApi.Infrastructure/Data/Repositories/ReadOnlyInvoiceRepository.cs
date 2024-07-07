using System;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using JHipsterNet.Core.Pagination;
using JHipsterNet.Core.Pagination.Extensions;
using BillingApi.Domain.Entities;
using BillingApi.Domain.Repositories.Interfaces;
using BillingApi.Infrastructure.Data.Extensions;

namespace BillingApi.Infrastructure.Data.Repositories
{
    public class ReadOnlyInvoiceRepository : ReadOnlyGenericRepository<Invoice, long?>, IReadOnlyInvoiceRepository
    {
        public ReadOnlyInvoiceRepository(IUnitOfWork context) : base(context)
        {
        }
    }
}
