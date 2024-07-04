using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using BillingApp.Client.Models;

namespace BillingApp.Client.Services.EntityServices.Product
{
    public interface IProductService
    {
        public Task<IList<ProductModel>> GetAll();

        public Task<ProductModel> Get(string id);

        public Task Add(ProductModel model);

        Task Update(ProductModel model);

        Task Delete(string id);
    }
}
