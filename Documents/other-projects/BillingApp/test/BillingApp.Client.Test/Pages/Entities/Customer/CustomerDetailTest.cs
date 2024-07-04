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
using BillingApp.Client.Pages.Entities.Customer;
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Customer;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Xunit;

namespace BillingApp.Client.Test.Pages.Entities.Customer;

public class CustomerDetailTest : TestContext
{
    private readonly Mock<ICustomerService> _customerService;
    private readonly Mock<INavigationService> _navigationService;
    private readonly AutoFixture.Fixture _fixture = new AutoFixture.Fixture();

    public CustomerDetailTest()
    {
        _customerService = new Mock<ICustomerService>();
        _navigationService = new Mock<INavigationService>();
        Services.AddSingleton<ICustomerService>(_customerService.Object);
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
    public void Should_DisplayCustomer_When_IdIsPresent()
    {
        //Arrange
        var customer = _fixture.Create<CustomerModel>();
        _customerService.Setup(service => service.Get(It.IsAny<string>())).Returns(Task.FromResult(customer));
        var customerDetail = RenderComponent<CustomerDetail>(ComponentParameter.CreateParameter("Id", customer.Id));

        // Act
        var title = customerDetail.Find("h2");

        // Assert
        title.MarkupMatches($"<h2><span>Customer</span>{customer.Id}</h2>");

    }

    [Fact]
    public void Should_NotDisplayCustomer_When_IdIsNotPresent()
    {
        //Arrange
        _customerService.Setup(service => service.Get(It.IsAny<string>())).Returns(Task.FromResult(new CustomerModel()));
        var customerDetail = RenderComponent<CustomerDetail>();

        // Act
        var title = customerDetail.Find("div.col-8");

        // Assert
        title.Children.Length.Should().Be(0);

    }
}
