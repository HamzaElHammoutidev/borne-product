using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Blazored.Modal.Services;
using BillingApp.Client.Models;
using BillingApp.Client.Services.EntityServices.Invoice;
using BillingApp.Client.Shared;
using Microsoft.AspNetCore.Components;

namespace BillingApp.Client.Pages.Entities.Invoice
{
    public partial class Invoice : ComponentBase
    {
        [Inject]
        private IInvoiceService InvoiceService { get; set; }

        [CascadingParameter]
        private IModalService ModalService { get; set; }

        private IList<InvoiceModel> Invoices { get; set; } = new List<InvoiceModel>();

        protected override async Task OnInitializedAsync()
        {
            Invoices = await InvoiceService.GetAll();
        }

        private async Task Delete(long? invoicesId)
        {
            var deleteModal = ModalService.Show<DeleteModal>("Confirm delete operation");
            var deleteResult = await deleteModal.Result;
            if (!deleteResult.Cancelled)
            {
                await InvoiceService.Delete(invoicesId.ToString());
                Invoices.Remove(Invoices.First(invoices => invoices.Id.Equals(invoicesId)));
            }
        }
    }
}
