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
using BillingApp.Client.Pages.Entities.Invoice;
using BillingApp.Client.Pages.Utils;
using BillingApp.Client.Services.EntityServices.Invoice;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Xunit;

namespace BillingApp.Client.Test.Pages.Entities.Invoice;

public class InvoiceDetailTest : TestContext
{
    private readonly Mock<IInvoiceService> _invoiceService;
    private readonly Mock<INavigationService> _navigationService;
    private readonly AutoFixture.Fixture _fixture = new AutoFixture.Fixture();

    public InvoiceDetailTest()
    {
        _invoiceService = new Mock<IInvoiceService>();
        _navigationService = new Mock<INavigationService>();
        Services.AddSingleton<IInvoiceService>(_invoiceService.Object);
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
    public void Should_DisplayInvoice_When_IdIsPresent()
    {
        //Arrange
        var invoice = _fixture.Create<InvoiceModel>();
        _invoiceService.Setup(service => service.Get(It.IsAny<string>())).Returns(Task.FromResult(invoice));
        var invoiceDetail = RenderComponent<InvoiceDetail>(ComponentParameter.CreateParameter("Id", invoice.Id));

        // Act
        var title = invoiceDetail.Find("h2");

        // Assert
        title.MarkupMatches($"<h2><span>Invoice</span>{invoice.Id}</h2>");

    }

    [Fact]
    public void Should_NotDisplayInvoice_When_IdIsNotPresent()
    {
        //Arrange
        _invoiceService.Setup(service => service.Get(It.IsAny<string>())).Returns(Task.FromResult(new InvoiceModel()));
        var invoiceDetail = RenderComponent<InvoiceDetail>();

        // Act
        var title = invoiceDetail.Find("div.col-8");

        // Assert
        title.Children.Length.Should().Be(0);

    }
}
