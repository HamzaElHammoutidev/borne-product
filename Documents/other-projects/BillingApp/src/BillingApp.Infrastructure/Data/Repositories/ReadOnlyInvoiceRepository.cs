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
    public class ReadOnlyInvoiceRepository : ReadOnlyGenericRepository<Invoice, long?>, IReadOnlyInvoiceRepository
    {
        public ReadOnlyInvoiceRepository(IUnitOfWork context) : base(context)
        {
        }
    }
}
