using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using BillingApp.Client.Models;
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Payment;
using BillingApp.Client.Services.EntityServices.Invoice;

using Microsoft.AspNetCore.Components;

namespace BillingApp.Client.Pages.Entities.Payment
{
    public partial class PaymentUpdate : ComponentBase
    {
        [Parameter]
        public long? Id { get; set; }

        [Inject]
        private IPaymentService PaymentService { get; set; }

        [Inject]
        private INavigationService NavigationService { get; set; }

        [Inject]
        private IInvoiceService InvoiceService { get; set; }

        private IEnumerable<InvoiceModel> Invoices { get; set; } = new List<InvoiceModel>();

        public PaymentModel PaymentModel { get; set; } = new PaymentModel();

        public IEnumerable<long?> InvoiceIds { get; set; } = new List<long?>();

        public long? InvoiceId { get; set; }

        protected override async Task OnInitializedAsync()
        {
            Invoices = await InvoiceService.GetAll();
            InvoiceIds = Invoices.Select(invoice => invoice.Id).ToList();

            if (Id != 0 && Id != null)
            {
                PaymentModel = await PaymentService.Get(Id.ToString());
                InvoiceId = PaymentModel.InvoiceId;
            }
        }

        private void Back()
        {
            NavigationService.Previous();
        }

        private async Task Save()
        {
            PaymentModel.InvoiceId = Invoices?.SingleOrDefault(invoice => invoice.Id.Equals(InvoiceId))?.Id;

            if (Id != 0 && Id != null)
            {
                await PaymentService.Update(PaymentModel);
            }
            else
            {
                await PaymentService.Add(PaymentModel);
            }
            NavigationService.Previous();
        }
    }
}
