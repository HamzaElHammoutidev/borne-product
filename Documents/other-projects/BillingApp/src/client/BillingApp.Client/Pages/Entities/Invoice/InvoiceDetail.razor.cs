using System;
using System.Threading.Tasks;
using BillingApp.Client.Models;
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Invoice;
using Microsoft.AspNetCore.Components;

namespace BillingApp.Client.Pages.Entities.Invoice
{
    public partial class InvoiceDetail : ComponentBase
    {
        [Parameter]
        public long? Id { get; set; }

        [Inject]
        public IInvoiceService InvoiceService { get; set; }

        [Inject]
        public INavigationService NavigationService { get; set; }

        public InvoiceModel Invoice { get; set; } = new InvoiceModel();

        protected override async Task OnInitializedAsync()
        {
            if (Id != 0 && Id != null)
            {
                Invoice = await InvoiceService.Get(Id.ToString());
            }
        }

        private void Back()
        {
            NavigationService.Previous();
        }
    }
}
