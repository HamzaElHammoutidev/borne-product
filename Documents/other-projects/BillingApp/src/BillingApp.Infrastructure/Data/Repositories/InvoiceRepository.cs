using System;
using System.Linq;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using JHipsterNet.Core.Pagination;
using JHipsterNet.Core.Pagination.Extensions;
using BillingApp.Domain.Entities;
using BillingApp.Domain.Repositories.Interfaces;
using BillingApp.Infrastructure.Data.Extensions;

namespace BillingApp.Infrastructure.Data.Repositories
{
    public class InvoiceRepository : GenericRepository<Invoice, long?>, IInvoiceRepository
    {
        public InvoiceRepository(IUnitOfWork context) : base(context)
        {
        }

        public override async Task<Invoice> CreateOrUpdateAsync(Invoice invoice)
        {
            List<Type> entitiesToBeUpdated = new List<Type>();
            return await base.CreateOrUpdateAsync(invoice, entitiesToBeUpdated);
        }
    }
}
