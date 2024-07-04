using System;
using System.Threading.Tasks;
using BillingApp.Client.Models;
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Payment;
using Microsoft.AspNetCore.Components;

namespace BillingApp.Client.Pages.Entities.Payment
{
    public partial class PaymentDetail : ComponentBase
    {
        [Parameter]
        public long? Id { get; set; }

        [Inject]
        public IPaymentService PaymentService { get; set; }

        [Inject]
        public INavigationService NavigationService { get; set; }

        public PaymentModel Payment { get; set; } = new PaymentModel();

        protected override async Task OnInitializedAsync()
        {
            if (Id != 0 && Id != null)
            {
                Payment = await PaymentService.Get(Id.ToString());
            }
        }

        private void Back()
        {
            NavigationService.Previous();
        }
    }
}
