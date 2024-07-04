using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Blazored.Modal.Services;
using BillingApp.Client.Models;
using BillingApp.Client.Services.EntityServices.Customer;
using BillingApp.Client.Shared;
using Microsoft.AspNetCore.Components;

namespace BillingApp.Client.Pages.Entities.Customer
{
    public partial class Customer : ComponentBase
    {
        [Inject]
        private ICustomerService CustomerService { get; set; }

        [CascadingParameter]
        private IModalService ModalService { get; set; }

        private IList<CustomerModel> Customers { get; set; } = new List<CustomerModel>();

        protected override async Task OnInitializedAsync()
        {
            Customers = await CustomerService.GetAll();
        }

        private async Task Delete(long? customersId)
        {
            var deleteModal = ModalService.Show<DeleteModal>("Confirm delete operation");
            var deleteResult = await deleteModal.Result;
            if (!deleteResult.Cancelled)
            {
                await CustomerService.Delete(customersId.ToString());
                Customers.Remove(Customers.First(customers => customers.Id.Equals(customersId)));
            }
        }
    }
}
