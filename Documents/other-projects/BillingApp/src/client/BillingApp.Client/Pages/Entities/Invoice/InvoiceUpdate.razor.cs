using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using BillingApp.Client.Models;
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Invoice;
using BillingApp.Client.Services.EntityServices.Payment;

using BillingApp.Client.Services.EntityServices.Product;

using BillingApp.Client.Services.EntityServices.Customer;

using Microsoft.AspNetCore.Components;

namespace BillingApp.Client.Pages.Entities.Invoice
{
    public partial class InvoiceUpdate : ComponentBase
    {
        [Parameter]
        public long? Id { get; set; }

        [Inject]
        private IInvoiceService InvoiceService { get; set; }

        [Inject]
        private INavigationService NavigationService { get; set; }

        [Inject]
        private ICustomerService CustomerService { get; set; }

        private IEnumerable<CustomerModel> Customers { get; set; } = new List<CustomerModel>();

        public InvoiceModel InvoiceModel { get; set; } = new InvoiceModel();

        public IEnumerable<long?> CustomerIds { get; set; } = new List<long?>();

        public long? CustomerId { get; set; }

        protected override async Task OnInitializedAsync()
        {
            Customers = await CustomerService.GetAll();
            CustomerIds = Customers.Select(customer => customer.Id).ToList();

            if (Id != 0 && Id != null)
            {
                InvoiceModel = await InvoiceService.Get(Id.ToString());
                CustomerId = InvoiceModel.CustomerId;
            }
        }

        private void Back()
        {
            NavigationService.Previous();
        }

        private async Task Save()
        {
            InvoiceModel.CustomerId = Customers?.SingleOrDefault(customer => customer.Id.Equals(CustomerId))?.Id;

            if (Id != 0 && Id != null)
            {
                await InvoiceService.Update(InvoiceModel);
            }
            else
            {
                await InvoiceService.Add(InvoiceModel);
            }
            NavigationService.Previous();
        }
    }
}
