using System.Linq;
using System.Threading.Tasks;
using AutoFixture;
using Blazorise;
using Blazorise.Bootstrap;
using Blazorise.Icons.FontAwesome;
using Bunit;
using Bunit.Rendering;
using FluentAssertions;
using BillingApp.Client.Models;
using BillingApp.Client.Pages.Entities.Product;
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Product;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Xunit;

namespace BillingApp.Client.Test.Pages.Entities.Product;

public class ProductDetailTest : TestContext
{
    private readonly Mock<IProductService> _productService;
    private readonly Mock<INavigationService> _navigationService;
    private readonly AutoFixture.Fixture _fixture = new AutoFixture.Fixture();

    public ProductDetailTest()
    {
        _productService = new Mock<IProductService>();
        _navigationService = new Mock<INavigationService>();
        Services.AddSingleton<IProductService>(_productService.Object);
        Services.AddSingleton<INavigationService>(_navigationService.Object);
        Services.AddBlazorise(options =>
            {
                options.Immediate = true;
            })
            .Replace(ServiceDescriptor.Transient<IComponentActivator, ComponentActivator>())
            .AddBootstrapProviders()
            .AddFontAwesomeIcons();
        //This code is needed to support recursion
        _fixture.Behaviors.OfType<ThrowingRecursionBehavior>().ToList()
            .ForEach(b => _fixture.Behaviors.Remove(b));
        _fixture.Behaviors.Add(new OmitOnRecursionBehavior(1));
        JSInterop.Mode = JSRuntimeMode.Loose;
    }

    [Fact]
    public void Should_DisplayProduct_When_IdIsPresent()
    {
        //Arrange
        var product = _fixture.Create<ProductModel>();
        _productService.Setup(service => service.Get(It.IsAny<string>())).Returns(Task.FromResult(product));
        var productDetail = RenderComponent<ProductDetail>(ComponentParameter.CreateParameter("Id", product.Id));

        // Act
        var title = productDetail.Find("h2");

        // Assert
        title.MarkupMatches($"<h2><span>Product</span>{product.Id}</h2>");

    }

    [Fact]
    public void Should_NotDisplayProduct_When_IdIsNotPresent()
    {
        //Arrange
        _productService.Setup(service => service.Get(It.IsAny<string>())).Returns(Task.FromResult(new ProductModel()));
        var productDetail = RenderComponent<ProductDetail>();

        // Act
        var title = productDetail.Find("div.col-8");

        // Assert
        title.Children.Length.Should().Be(0);

    }
}
