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
using BillingApp.Client.Services.EntityServices.Payment;
using BillingApp.Client.Services.EntityServices.Invoice;
using BillingApp.Client.Shared;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Toolbelt.Blazor.Extensions.DependencyInjection;
using Xunit;

namespace BillingApp.Client.Test.Pages.Entities.Payment;

public class PaymentUpdateTest : TestContext
{
    private readonly Mock<IPaymentService> _paymentService;
    private readonly Mock<IInvoiceService> _invoiceService;
    private readonly Mock<Blazored.Modal.Services.IModalService> _modalService;
    private readonly Mock<INavigationService> _navigationService;
    private readonly AutoFixture.Fixture _fixture = new AutoFixture.Fixture();

    public PaymentUpdateTest()
    {
        _paymentService = new Mock<IPaymentService>();
        _modalService = new Mock<Blazored.Modal.Services.IModalService>();
        _navigationService = new Mock<INavigationService>();
        _invoiceService = new Mock<IInvoiceService>();
        Services.AddSingleton<IInvoiceService>(_invoiceService.Object);
        Services.AddSingleton<INavigationService>(_navigationService.Object);
        Services.AddSingleton<IPaymentService>(_paymentService.Object);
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
    public void Should_UpdateSelectedPayment_When_FormIsSubmitWithId()
    {
        //Arrange
        var invoices = _fixture.CreateMany<InvoiceModel>(10);
        _invoiceService.Setup(service => service.GetAll()).Returns(Task.FromResult(invoices.ToList() as IList<InvoiceModel>));

        var paymentToUpdate = _fixture.Create<PaymentModel>();
        paymentToUpdate.Id = 1L;

        _paymentService.Setup(service => service.Get(It.IsAny<string>())).Returns(Task.FromResult(paymentToUpdate));

        var updatePaymentPage = RenderComponent<BillingApp.Client.Pages.Entities.Payment.PaymentUpdate>(ComponentParameter.CreateParameter("Id", 1L));

        // Act
        var paymentForm = updatePaymentPage.Find("form");
        paymentForm.Submit();

        // Assert
        _paymentService.Verify(service => service.Update(paymentToUpdate), Times.Once);
    }

    [Fact]
    public void Should_AddPayment_When_FormIsSubmitWithoutId()
    {
        //Arrange
        var invoices = _fixture.CreateMany<InvoiceModel>(10);
        _invoiceService.Setup(service => service.GetAll()).Returns(Task.FromResult(invoices.ToList() as IList<InvoiceModel>));

        var updatePaymentPage = RenderComponent<BillingApp.Client.Pages.Entities.Payment.PaymentUpdate>();

        // Act
        var paymentForm = updatePaymentPage.Find("form");
        paymentForm.Submit();

        // Assert
        _paymentService.Verify(service => service.Add(It.IsAny<PaymentModel>()), Times.Once);
    }

}
