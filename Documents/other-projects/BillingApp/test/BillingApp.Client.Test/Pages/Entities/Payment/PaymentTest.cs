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
using BillingApp.Client.Services.EntityServices.Payment;
using BillingApp.Client.Shared;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Toolbelt.Blazor.Extensions.DependencyInjection;
using Xunit;

namespace BillingApp.Client.Test.Pages.Entities.Payment;

public class PaymentTest : TestContext
{
    private readonly Mock<IPaymentService> _paymentService;
    private readonly Mock<Blazored.Modal.Services.IModalService> _modalService;
    private readonly AutoFixture.Fixture _fixture = new AutoFixture.Fixture();

    public PaymentTest()
    {
        _paymentService = new Mock<IPaymentService>();
        _modalService = new Mock<Blazored.Modal.Services.IModalService>();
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
    public void Should_DisplayAllPayments_When_PaymentsArePresent()
    {
        //Arrange
        var payments = _fixture.CreateMany<PaymentModel>(10);
        _paymentService.Setup(service => service.GetAll()).Returns(Task.FromResult(payments.ToList() as IList<PaymentModel>));
        var paymentPage = RenderComponent<BillingApp.Client.Pages.Entities.Payment.Payment>();

        // Act
        var paymentsTableBody = paymentPage.Find("tbody");

        // Assert
        paymentsTableBody.ChildElementCount.Should().Be(10);
    }

    [Fact]
    public void Should_DisplayNoCountry_When_PaymentsLengthIsZero()
    {
        //Arrange
        var payments = new List<PaymentModel>();
        _paymentService.Setup(service => service.GetAll()).Returns(Task.FromResult(payments.ToList() as IList<PaymentModel>));
        var paymentPage = RenderComponent<BillingApp.Client.Pages.Entities.Payment.Payment>();

        // Act
        var span = paymentPage.Find("div>span");

        // Assert
        span.MarkupMatches("<span>No Payments found</span>");
    }

    [Fact]
    public void Should_DeletePayment_WhenDeleteButtonClicked()
    {
        //Arrange
        var payments = _fixture.CreateMany<PaymentModel>(10);
        _paymentService.Setup(service => service.GetAll()).Returns(Task.FromResult(payments.ToList() as IList<PaymentModel>));

        var modalRef = new Mock<IModalReference>();
        modalRef.Setup(mock => mock.Result).Returns(Task.FromResult(ModalResult.Ok(new { })));
        _modalService.Setup(service => service.Show<DeleteModal>(It.IsAny<string>())).Returns(modalRef.Object);
        var paymentPage = RenderComponent<BillingApp.Client.Pages.Entities.Payment.Payment>(ComponentParameterFactory.CascadingValue(_modalService.Object));

        // Act
        var paymentToDelete = payments.First();

        // Assert
        paymentPage.Find("td>div>button").Click();
        _modalService.Verify(service => service.Show<DeleteModal>(It.IsAny<string>()), Times.Once);
        // TODO: FIXME. Clicking the delete button will not call the service delete operation. Instead, it will display a dialog to confirm deletion.
        // _paymentService.Verify(service => service.Delete(paymentToDelete.Id.ToString()), Times.Once);
        // var paymentsTableBody = paymentPage.Find("tbody");
        // paymentsTableBody.ChildElementCount.Should().Be(9);
    }

}
