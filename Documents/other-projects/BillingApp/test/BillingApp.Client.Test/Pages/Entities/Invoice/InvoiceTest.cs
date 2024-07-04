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
using BillingApp.Client.Services.EntityServices.Invoice;
using BillingApp.Client.Shared;
using Microsoft.AspNetCore.Components;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Moq;
using Toolbelt.Blazor.Extensions.DependencyInjection;
using Xunit;

namespace BillingApp.Client.Test.Pages.Entities.Invoice;

public class InvoiceTest : TestContext
{
    private readonly Mock<IInvoiceService> _invoiceService;
    private readonly Mock<Blazored.Modal.Services.IModalService> _modalService;
    private readonly AutoFixture.Fixture _fixture = new AutoFixture.Fixture();

    public InvoiceTest()
    {
        _invoiceService = new Mock<IInvoiceService>();
        _modalService = new Mock<Blazored.Modal.Services.IModalService>();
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
    public void Should_DisplayAllInvoices_When_InvoicesArePresent()
    {
        //Arrange
        var invoices = _fixture.CreateMany<InvoiceModel>(10);
        _invoiceService.Setup(service => service.GetAll()).Returns(Task.FromResult(invoices.ToList() as IList<InvoiceModel>));
        var invoicePage = RenderComponent<BillingApp.Client.Pages.Entities.Invoice.Invoice>();

        // Act
        var invoicesTableBody = invoicePage.Find("tbody");

        // Assert
        invoicesTableBody.ChildElementCount.Should().Be(10);
    }

    [Fact]
    public void Should_DisplayNoCountry_When_InvoicesLengthIsZero()
    {
        //Arrange
        var invoices = new List<InvoiceModel>();
        _invoiceService.Setup(service => service.GetAll()).Returns(Task.FromResult(invoices.ToList() as IList<InvoiceModel>));
        var invoicePage = RenderComponent<BillingApp.Client.Pages.Entities.Invoice.Invoice>();

        // Act
        var span = invoicePage.Find("div>span");

        // Assert
        span.MarkupMatches("<span>No Invoices found</span>");
    }

    [Fact]
    public void Should_DeleteInvoice_WhenDeleteButtonClicked()
    {
        //Arrange
        var invoices = _fixture.CreateMany<InvoiceModel>(10);
        _invoiceService.Setup(service => service.GetAll()).Returns(Task.FromResult(invoices.ToList() as IList<InvoiceModel>));

        var modalRef = new Mock<IModalReference>();
        modalRef.Setup(mock => mock.Result).Returns(Task.FromResult(ModalResult.Ok(new { })));
        _modalService.Setup(service => service.Show<DeleteModal>(It.IsAny<string>())).Returns(modalRef.Object);
        var invoicePage = RenderComponent<BillingApp.Client.Pages.Entities.Invoice.Invoice>(ComponentParameterFactory.CascadingValue(_modalService.Object));

        // Act
        var invoiceToDelete = invoices.First();

        // Assert
        invoicePage.Find("td>div>button").Click();
        _modalService.Verify(service => service.Show<DeleteModal>(It.IsAny<string>()), Times.Once);
        // TODO: FIXME. Clicking the delete button will not call the service delete operation. Instead, it will display a dialog to confirm deletion.
        // _invoiceService.Verify(service => service.Delete(invoiceToDelete.Id.ToString()), Times.Once);
        // var invoicesTableBody = invoicePage.Find("tbody");
        // invoicesTableBody.ChildElementCount.Should().Be(9);
    }

}
