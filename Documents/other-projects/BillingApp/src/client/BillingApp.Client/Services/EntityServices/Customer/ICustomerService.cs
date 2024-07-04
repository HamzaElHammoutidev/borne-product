using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using BillingApp.Client.Models;

namespace BillingApp.Client.Services.EntityServices.Customer
{
    public interface ICustomerService
    {
        public Task<IList<CustomerModel>> GetAll();

        public Task<CustomerModel> Get(string id);

        public Task Add(CustomerModel model);

        Task Update(CustomerModel model);

        Task Delete(string id);
    }
}
