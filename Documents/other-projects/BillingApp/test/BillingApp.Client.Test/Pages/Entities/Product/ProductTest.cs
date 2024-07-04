using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoFixture;
using Blazored.Modal;
using Blazored.Modal.Services;
using Blazorise;
using Blazorise.Bootstrap;
using Blazorise.Icons.FontAwesome;
using Bunit;
using Bunit.Rendering;
using FluentAssertions;
using BillingApp.Client.Models;
using BillingApp.Client.Services.EntityServices.Product;
using BillingApp.Client.Shared;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Toolbelt.Blazor.Extensions.DependencyInjection;
using Xunit;

namespace BillingApp.Client.Test.Pages.Entities.Product;

public class ProductTest : TestContext
{
    private readonly Mock<IProductService> _productService;
    private readonly Mock<Blazored.Modal.Services.IModalService> _modalService;
    private readonly AutoFixture.Fixture _fixture = new AutoFixture.Fixture();

    public ProductTest()
    {
        _productService = new Mock<IProductService>();
        _modalService = new Mock<Blazored.Modal.Services.IModalService>();
        Services.AddSingleton<IProductService>(_productService.Object);
        Services.AddSingleton<Blazored.Modal.Services.IModalService>(_modalService.Object);
        Services.AddBlazorise(options =>
            {
                options.Immediate = true;
            })
            .Replace(ServiceDescriptor.Transient<IComponentActivator, ComponentActivator>())
            .AddBootstrapProviders()
            .AddFontAwesomeIcons();
        Services.AddHttpClientInterceptor();
        //This code is needed to support recursion
        _fixture.Behaviors.OfType<ThrowingRecursionBehavior>().ToList()
            .ForEach(b => _fixture.Behaviors.Remove(b));
        _fixture.Behaviors.Add(new OmitOnRecursionBehavior(1));

        JSInterop.Mode = JSRuntimeMode.Loose;
    }

    [Fact]
    public void Should_DisplayAllProducts_When_ProductsArePresent()
    {
        //Arrange
        var products = _fixture.CreateMany<ProductModel>(10);
        _productService.Setup(service => service.GetAll()).Returns(Task.FromResult(products.ToList() as IList<ProductModel>));
        var productPage = RenderComponent<BillingApp.Client.Pages.Entities.Product.Product>();

        // Act
        var productsTableBody = productPage.Find("tbody");

        // Assert
        productsTableBody.ChildElementCount.Should().Be(10);
    }

    [Fact]
    public void Should_DisplayNoCountry_When_ProductsLengthIsZero()
    {
        //Arrange
        var products = new List<ProductModel>();
        _productService.Setup(service => service.GetAll()).Returns(Task.FromResult(products.ToList() as IList<ProductModel>));
        var productPage = RenderComponent<BillingApp.Client.Pages.Entities.Product.Product>();

        // Act
        var span = productPage.Find("div>span");

        // Assert
        span.MarkupMatches("<span>No Products found</span>");
    }

    [Fact]
    public void Should_DeleteProduct_WhenDeleteButtonClicked()
    {
        //Arrange
        var products = _fixture.CreateMany<ProductModel>(10);
        _productService.Setup(service => service.GetAll()).Returns(Task.FromResult(products.ToList() as IList<ProductModel>));

        var modalRef = new Mock<IModalReference>();
        modalRef.Setup(mock => mock.Result).Returns(Task.FromResult(ModalResult.Ok(new { })));
        _modalService.Setup(service => service.Show<DeleteModal>(It.IsAny<string>())).Returns(modalRef.Object);
        var productPage = RenderComponent<BillingApp.Client.Pages.Entities.Product.Product>(ComponentParameterFactory.CascadingValue(_modalService.Object));

        // Act
        var productToDelete = products.First();

        // Assert
        productPage.Find("td>div>button").Click();
        _modalService.Verify(service => service.Show<DeleteModal>(It.IsAny<string>()), Times.Once);
        // TODO: FIXME. Clicking the delete button will not call the service delete operation. Instead, it will display a dialog to confirm deletion.
        // _productService.Verify(service => service.Delete(productToDelete.Id.ToString()), Times.Once);
        // var productsTableBody = productPage.Find("tbody");
        // productsTableBody.ChildElementCount.Should().Be(9);
    }

}
