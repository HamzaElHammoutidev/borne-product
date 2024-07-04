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
using BillingApp.Client.Pages.Entities.Payment;
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Payment;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Xunit;

namespace BillingApp.Client.Test.Pages.Entities.Payment;

public class PaymentDetailTest : TestContext
{
    private readonly Mock<IPaymentService> _paymentService;
    private readonly Mock<INavigationService> _navigationService;
    private readonly AutoFixture.Fixture _fixture = new AutoFixture.Fixture();

    public PaymentDetailTest()
    {
        _paymentService = new Mock<IPaymentService>();
        _navigationService = new Mock<INavigationService>();
        Services.AddSingleton<IPaymentService>(_paymentService.Object);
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
    public void Should_DisplayPayment_When_IdIsPresent()
    {
        //Arrange
        var payment = _fixture.Create<PaymentModel>();
        _paymentService.Setup(service => service.Get(It.IsAny<string>())).Returns(Task.FromResult(payment));
        var paymentDetail = RenderComponent<PaymentDetail>(ComponentParameter.CreateParameter("Id", payment.Id));

        // Act
        var title = paymentDetail.Find("h2");

        // Assert
        title.MarkupMatches($"<h2><span>Payment</span>{payment.Id}</h2>");

    }

    [Fact]
    public void Should_NotDisplayPayment_When_IdIsNotPresent()
    {
        //Arrange
        _paymentService.Setup(service => service.Get(It.IsAny<string>())).Returns(Task.FromResult(new PaymentModel()));
        var paymentDetail = RenderComponent<PaymentDetail>();

        // Act
        var title = paymentDetail.Find("div.col-8");

        // Assert
        title.Children.Length.Should().Be(0);

    }
}
