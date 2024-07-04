using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Blazored.Modal.Services;
using BillingApp.Client.Models;
using BillingApp.Client.Services.EntityServices.Product;
using BillingApp.Client.Shared;
using Microsoft.AspNetCore.Components;

namespace BillingApp.Client.Pages.Entities.Product
{
    public partial class Product : ComponentBase
    {
        [Inject]
        private IProductService ProductService { get; set; }

        [CascadingParameter]
        private IModalService ModalService { get; set; }

        private IList<ProductModel> Products { get; set; } = new List<ProductModel>();

        protected override async Task OnInitializedAsync()
        {
            Products = await ProductService.GetAll();
        }

        private async Task Delete(long? productsId)
        {
            var deleteModal = ModalService.Show<DeleteModal>("Confirm delete operation");
            var deleteResult = await deleteModal.Result;
            if (!deleteResult.Cancelled)
            {
                await ProductService.Delete(productsId.ToString());
                Products.Remove(Products.First(products => products.Id.Equals(productsId)));
            }
        }
    }
}
