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
using BillingApp.Client.Services.EntityServices.Invoice;
using BillingApp.Client.Services.EntityServices.Customer;
using BillingApp.Client.Shared;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Toolbelt.Blazor.Extensions.DependencyInjection;
using Xunit;

namespace BillingApp.Client.Test.Pages.Entities.Invoice;

public class InvoiceUpdateTest : TestContext
{
    private readonly Mock<IInvoiceService> _invoiceService;
    private readonly Mock<ICustomerService> _customerService;
    private readonly Mock<Blazored.Modal.Services.IModalService> _modalService;
    private readonly Mock<INavigationService> _navigationService;
    private readonly AutoFixture.Fixture _fixture = new AutoFixture.Fixture();

    public InvoiceUpdateTest()
    {
        _invoiceService = new Mock<IInvoiceService>();
        _modalService = new Mock<Blazored.Modal.Services.IModalService>();
        _navigationService = new Mock<INavigationService>();
        _customerService = new Mock<ICustomerService>();
        Services.AddSingleton<ICustomerService>(_customerService.Object);
        Services.AddSingleton<INavigationService>(_navigationService.Object);
        Services.AddSingleton<IInvoiceService>(_invoiceService.Object);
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
    public void Should_UpdateSelectedInvoice_When_FormIsSubmitWithId()
    {
        //Arrange
        var customers = _fixture.CreateMany<CustomerModel>(10);
        _customerService.Setup(service => service.GetAll()).Returns(Task.FromResult(customers.ToList() as IList<CustomerModel>));

        var invoiceToUpdate = _fixture.Create<InvoiceModel>();
        invoiceToUpdate.Id = 1L;

        _invoiceService.Setup(service => service.Get(It.IsAny<string>())).Returns(Task.FromResult(invoiceToUpdate));

        var updateInvoicePage = RenderComponent<BillingApp.Client.Pages.Entities.Invoice.InvoiceUpdate>(ComponentParameter.CreateParameter("Id", 1L));

        // Act
        var invoiceForm = updateInvoicePage.Find("form");
        invoiceForm.Submit();

        // Assert
        _invoiceService.Verify(service => service.Update(invoiceToUpdate), Times.Once);
    }

    [Fact]
    public void Should_AddInvoice_When_FormIsSubmitWithoutId()
    {
        //Arrange
        var customers = _fixture.CreateMany<CustomerModel>(10);
        _customerService.Setup(service => service.GetAll()).Returns(Task.FromResult(customers.ToList() as IList<CustomerModel>));

        var updateInvoicePage = RenderComponent<BillingApp.Client.Pages.Entities.Invoice.InvoiceUpdate>();

        // Act
        var invoiceForm = updateInvoicePage.Find("form");
        invoiceForm.Submit();

        // Assert
        _invoiceService.Verify(service => service.Add(It.IsAny<InvoiceModel>()), Times.Once);
    }

}
