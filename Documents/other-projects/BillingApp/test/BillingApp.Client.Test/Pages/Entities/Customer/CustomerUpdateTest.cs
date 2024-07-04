using System;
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
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Customer;
using BillingApp.Client.Shared;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Toolbelt.Blazor.Extensions.DependencyInjection;
using Xunit;

namespace BillingApp.Client.Test.Pages.Entities.Customer;

public class CustomerUpdateTest : TestContext
{
    private readonly Mock<ICustomerService> _customerService;
    private readonly Mock<Blazored.Modal.Services.IModalService> _modalService;
    private readonly Mock<INavigationService> _navigationService;
    private readonly AutoFixture.Fixture _fixture = new AutoFixture.Fixture();

    public CustomerUpdateTest()
    {
        _customerService = new Mock<ICustomerService>();
        _modalService = new Mock<Blazored.Modal.Services.IModalService>();
        _navigationService = new Mock<INavigationService>();
        Services.AddSingleton<INavigationService>(_navigationService.Object);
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
    public void Should_UpdateSelectedCustomer_When_FormIsSubmitWithId()
    {
        //Arrange

        var customerToUpdate = _fixture.Create<CustomerModel>();
        customerToUpdate.Id = 1L;

        _customerService.Setup(service => service.Get(It.IsAny<string>())).Returns(Task.FromResult(customerToUpdate));

        var updateCustomerPage = RenderComponent<BillingApp.Client.Pages.Entities.Customer.CustomerUpdate>(ComponentParameter.CreateParameter("Id", 1L));

        // Act
        var customerForm = updateCustomerPage.Find("form");
        customerForm.Submit();

        // Assert
        _customerService.Verify(service => service.Update(customerToUpdate), Times.Once);
    }

    [Fact]
    public void Should_AddCustomer_When_FormIsSubmitWithoutId()
    {
        //Arrange

        var updateCustomerPage = RenderComponent<BillingApp.Client.Pages.Entities.Customer.CustomerUpdate>();

        // Act
        var customerForm = updateCustomerPage.Find("form");
        customerForm.Submit();

        // Assert
        _customerService.Verify(service => service.Add(It.IsAny<CustomerModel>()), Times.Once);
    }

}
