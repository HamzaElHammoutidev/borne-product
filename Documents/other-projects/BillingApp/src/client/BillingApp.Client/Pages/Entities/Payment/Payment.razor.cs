using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Blazored.Modal.Services;
using BillingApp.Client.Models;
using BillingApp.Client.Services.EntityServices.Payment;
using BillingApp.Client.Shared;
using Microsoft.AspNetCore.Components;

namespace BillingApp.Client.Pages.Entities.Payment
{
    public partial class Payment : ComponentBase
    {
        [Inject]
        private IPaymentService PaymentService { get; set; }

        [CascadingParameter]
        private IModalService ModalService { get; set; }

        private IList<PaymentModel> Payments { get; set; } = new List<PaymentModel>();

        protected override async Task OnInitializedAsync()
        {
            Payments = await PaymentService.GetAll();
        }

        private async Task Delete(long? paymentsId)
        {
            var deleteModal = ModalService.Show<DeleteModal>("Confirm delete operation");
            var deleteResult = await deleteModal.Result;
            if (!deleteResult.Cancelled)
            {
                await PaymentService.Delete(paymentsId.ToString());
                Payments.Remove(Payments.First(payments => payments.Id.Equals(paymentsId)));
            }
        }
    }
}
