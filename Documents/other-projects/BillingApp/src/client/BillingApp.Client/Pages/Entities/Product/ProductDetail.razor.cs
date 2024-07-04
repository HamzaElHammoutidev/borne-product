using System;
using System.Threading.Tasks;
using BillingApp.Client.Models;
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Product;
using Microsoft.AspNetCore.Components;

namespace BillingApp.Client.Pages.Entities.Product
{
    public partial class ProductDetail : ComponentBase
    {
        [Parameter]
        public long? Id { get; set; }

        [Inject]
        public IProductService ProductService { get; set; }

        [Inject]
        public INavigationService NavigationService { get; set; }

        public ProductModel Product { get; set; } = new ProductModel();

        protected override async Task OnInitializedAsync()
        {
            if (Id != 0 && Id != null)
            {
                Product = await ProductService.Get(Id.ToString());
            }
        }

        private void Back()
        {
            NavigationService.Previous();
        }
    }
}
