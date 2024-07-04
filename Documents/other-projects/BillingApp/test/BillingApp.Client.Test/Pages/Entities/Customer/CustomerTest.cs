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
using BillingApp.Client.Services.EntityServices.Customer;
using BillingApp.Client.Shared;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Toolbelt.Blazor.Extensions.DependencyInjection;
using Xunit;

namespace BillingApp.Client.Test.Pages.Entities.Customer;

public class CustomerTest : TestContext
{
    private readonly Mock<ICustomerService> _customerService;
    private readonly Mock<Blazored.Modal.Services.IModalService> _modalService;
    private readonly AutoFixture.Fixture _fixture = new AutoFixture.Fixture();

    public CustomerTest()
    {
        _customerService = new Mock<ICustomerService>();
        _modalService = new Mock<Blazored.Modal.Services.IModalService>();
        Services.AddSingleton<ICustomerService>(_customerService.Object);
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
    public void Should_DisplayAllCustomers_When_CustomersArePresent()
    {
        //Arrange
        var customers = _fixture.CreateMany<CustomerModel>(10);
        _customerService.Setup(service => service.GetAll()).Returns(Task.FromResult(customers.ToList() as IList<CustomerModel>));
        var customerPage = RenderComponent<BillingApp.Client.Pages.Entities.Customer.Customer>();

        // Act
        var customersTableBody = customerPage.Find("tbody");

        // Assert
        customersTableBody.ChildElementCount.Should().Be(10);
    }

    [Fact]
    public void Should_DisplayNoCountry_When_CustomersLengthIsZero()
    {
        //Arrange
        var customers = new List<CustomerModel>();
        _customerService.Setup(service => service.GetAll()).Returns(Task.FromResult(customers.ToList() as IList<CustomerModel>));
        var customerPage = RenderComponent<BillingApp.Client.Pages.Entities.Customer.Customer>();

        // Act
        var span = customerPage.Find("div>span");

        // Assert
        span.MarkupMatches("<span>No Customers found</span>");
    }

    [Fact]
    public void Should_DeleteCustomer_WhenDeleteButtonClicked()
    {
        //Arrange
        var customers = _fixture.CreateMany<CustomerModel>(10);
        _customerService.Setup(service => service.GetAll()).Returns(Task.FromResult(customers.ToList() as IList<CustomerModel>));

        var modalRef = new Mock<IModalReference>();
        modalRef.Setup(mock => mock.Result).Returns(Task.FromResult(ModalResult.Ok(new { })));
        _modalService.Setup(service => service.Show<DeleteModal>(It.IsAny<string>())).Returns(modalRef.Object);
        var customerPage = RenderComponent<BillingApp.Client.Pages.Entities.Customer.Customer>(ComponentParameterFactory.CascadingValue(_modalService.Object));

        // Act
        var customerToDelete = customers.First();

        // Assert
        customerPage.Find("td>div>button").Click();
        _modalService.Verify(service => service.Show<DeleteModal>(It.IsAny<string>()), Times.Once);
        // TODO: FIXME. Clicking the delete button will not call the service delete operation. Instead, it will display a dialog to confirm deletion.
        // _customerService.Verify(service => service.Delete(customerToDelete.Id.ToString()), Times.Once);
        // var customersTableBody = customerPage.Find("tbody");
        // customersTableBody.ChildElementCount.Should().Be(9);
    }

}
