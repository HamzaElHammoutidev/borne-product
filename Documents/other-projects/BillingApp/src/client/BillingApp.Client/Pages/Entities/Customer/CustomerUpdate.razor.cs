using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using BillingApp.Client.Models;
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Customer;
using BillingApp.Client.Services.EntityServices.Invoice;

using Microsoft.AspNetCore.Components;

namespace BillingApp.Client.Pages.Entities.Customer
{
    public partial class CustomerUpdate : ComponentBase
    {
        [Parameter]
        public long? Id { get; set; }

        [Inject]
        private ICustomerService CustomerService { get; set; }

        [Inject]
        private INavigationService NavigationService { get; set; }

        public CustomerModel CustomerModel { get; set; } = new CustomerModel();

        protected override async Task OnInitializedAsync()
        {

            if (Id != 0 && Id != null)
            {
                CustomerModel = await CustomerService.Get(Id.ToString());
            }
        }

        private void Back()
        {
            NavigationService.Previous();
        }

        private async Task Save()
        {

            if (Id != 0 && Id != null)
            {
                await CustomerService.Update(CustomerModel);
            }
            else
            {
                await CustomerService.Add(CustomerModel);
            }
            NavigationService.Previous();
        }
    }
}
