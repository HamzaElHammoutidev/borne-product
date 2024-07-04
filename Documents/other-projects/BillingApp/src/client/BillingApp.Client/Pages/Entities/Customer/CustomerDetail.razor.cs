using System;
using System.Threading.Tasks;
using BillingApp.Client.Models;
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Customer;
using Microsoft.AspNetCore.Components;

namespace BillingApp.Client.Pages.Entities.Customer
{
    public partial class CustomerDetail : ComponentBase
    {
        [Parameter]
        public long? Id { get; set; }

        [Inject]
        public ICustomerService CustomerService { get; set; }

        [Inject]
        public INavigationService NavigationService { get; set; }

        public CustomerModel Customer { get; set; } = new CustomerModel();

        protected override async Task OnInitializedAsync()
        {
            if (Id != 0 && Id != null)
            {
                Customer = await CustomerService.Get(Id.ToString());
            }
        }

        private void Back()
        {
            NavigationService.Previous();
        }
    }
}
