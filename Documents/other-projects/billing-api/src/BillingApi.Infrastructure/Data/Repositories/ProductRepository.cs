using System;
using System.Linq;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using JHipsterNet.Core.Pagination;
using JHipsterNet.Core.Pagination.Extensions;
using BillingApi.Domain.Entities;
using BillingApi.Domain.Repositories.Interfaces;
using BillingApi.Infrastructure.Data.Extensions;

namespace BillingApi.Infrastructure.Data.Repositories
{
    public class ProductRepository : GenericRepository<Product, long?>, IProductRepository
    {
        public ProductRepository(IUnitOfWork context) : base(context)
        {
        }

        public override async Task<Product> CreateOrUpdateAsync(Product product)
        {
            List<Type> entitiesToBeUpdated = new List<Type>();
            return await base.CreateOrUpdateAsync(product, entitiesToBeUpdated);
        }
    }
}
