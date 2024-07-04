using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using BillingApp.Client.Models;

namespace BillingApp.Client.Services.EntityServices.Payment
{
    public interface IPaymentService
    {
        public Task<IList<PaymentModel>> GetAll();

        public Task<PaymentModel> Get(string id);

        public Task Add(PaymentModel model);

        Task Update(PaymentModel model);

        Task Delete(string id);
    }
}
