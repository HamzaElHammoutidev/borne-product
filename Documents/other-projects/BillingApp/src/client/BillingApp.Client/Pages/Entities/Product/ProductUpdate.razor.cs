using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using BillingApp.Client.Models;
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Product;
using BillingApp.Client.Services.EntityServices.Invoice;

using Microsoft.AspNetCore.Components;

namespace BillingApp.Client.Pages.Entities.Product
{
    public partial class ProductUpdate : ComponentBase
    {
        [Parameter]
        public long? Id { get; set; }

        [Inject]
        private IProductService ProductService { get; set; }

        [Inject]
        private INavigationService NavigationService { get; set; }

        [Inject]
        private IInvoiceService InvoiceService { get; set; }

        private IEnumerable<InvoiceModel> Invoices { get; set; } = new List<InvoiceModel>();

        public ProductModel ProductModel { get; set; } = new ProductModel();

        public IEnumerable<long?> InvoiceIds { get; set; } = new List<long?>();

        public long? InvoiceId { get; set; }

        protected override async Task OnInitializedAsync()
        {
            Invoices = await InvoiceService.GetAll();
            InvoiceIds = Invoices.Select(invoice => invoice.Id).ToList();

            if (Id != 0 && Id != null)
            {
                ProductModel = await ProductService.Get(Id.ToString());
                InvoiceId = ProductModel.InvoiceId;
            }
        }

        private void Back()
        {
            NavigationService.Previous();
        }

        private async Task Save()
        {
            ProductModel.InvoiceId = Invoices?.SingleOrDefault(invoice => invoice.Id.Equals(InvoiceId))?.Id;

            if (Id != 0 && Id != null)
            {
                await ProductService.Update(ProductModel);
            }
            else
            {
                await ProductService.Add(ProductModel);
            }
            NavigationService.Previous();
        }
    }
}
