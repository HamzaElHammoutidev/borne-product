
using AutoMapper;
using System;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Threading.Tasks;
using FluentAssertions;
using FluentAssertions.Extensions;
using BillingApp.Infrastructure.Data;
using BillingApp.Domain.Entities;
using BillingApp.Domain.Repositories.Interfaces;
using BillingApp.Crosscutting.Enums;
using BillingApp.Dto;
using BillingApp.Configuration.AutoMapper;
using BillingApp.Test.Setup;
using Microsoft.EntityFrameworkCore;
using Newtonsoft.Json.Linq;
using Xunit;

namespace BillingApp.Test.Controllers
{
    public class InvoicesControllerIntTest
    {
        public InvoicesControllerIntTest()
        {
            _factory = new AppWebApplicationFactory<TestStartup>().WithMockUser();
            _client = _factory.CreateClient();

            _invoiceRepository = _factory.GetRequiredService<IInvoiceRepository>();

            var config = new MapperConfiguration(cfg =>
            {
                cfg.AddProfile(new AutoMapperProfile());
            });
            _mapper = config.CreateMapper();

            InitTest();
        }

        private const string DefaultInvoiceNumber = "546c776b3e23f5f2ebdd3b03";
        private const string UpdatedInvoiceNumber = "546c776b3e23f5f2ebdd3b0a";

        private static readonly DateTime DefaultInvoiceDate = DateTime.UnixEpoch;
        private static readonly DateTime UpdatedInvoiceDate = DateTime.UtcNow;

        private static readonly DateTime DefaultDueDate = DateTime.UnixEpoch;
        private static readonly DateTime UpdatedDueDate = DateTime.UtcNow;

        private static readonly decimal DefaultTotalAmount = 1M;
        private static readonly decimal UpdatedTotalAmount = 2M;

        private const InvoiceStatus DefaultStatus = InvoiceStatus.UNPAID;
        private const InvoiceStatus UpdatedStatus = InvoiceStatus.UNPAID;

        private readonly AppWebApplicationFactory<TestStartup> _factory;
        private readonly HttpClient _client;
        private readonly IInvoiceRepository _invoiceRepository;

        private Invoice _invoice;

        private readonly IMapper _mapper;

        private Invoice CreateEntity()
        {
            return new Invoice
            {
                InvoiceNumber = DefaultInvoiceNumber,
                InvoiceDate = DefaultInvoiceDate,
                DueDate = DefaultDueDate,
                TotalAmount = DefaultTotalAmount,
                Status = DefaultStatus,
            };
        }

        private void InitTest()
        {
            _invoice = CreateEntity();
        }

        [Fact]
        public async Task CreateInvoice()
        {
            var databaseSizeBeforeCreate = await _invoiceRepository.CountAsync();

            // Create the Invoice
            InvoiceDto _invoiceDto = _mapper.Map<InvoiceDto>(_invoice);
            var response = await _client.PostAsync("/api/invoices", TestUtil.ToJsonContent(_invoiceDto));
            response.StatusCode.Should().Be(HttpStatusCode.Created);

            // Validate the Invoice in the database
            var invoiceList = await _invoiceRepository.GetAllAsync();
            invoiceList.Count().Should().Be(databaseSizeBeforeCreate + 1);
            var testInvoice = invoiceList.Last();
            testInvoice.InvoiceNumber.Should().Be(DefaultInvoiceNumber);
            testInvoice.InvoiceDate.Should().Be(DefaultInvoiceDate);
            testInvoice.DueDate.Should().Be(DefaultDueDate);
            testInvoice.TotalAmount.Should().Be(DefaultTotalAmount);
            testInvoice.Status.Should().Be(DefaultStatus);
        }

        [Fact]
        public async Task CreateInvoiceWithExistingId()
        {
            var databaseSizeBeforeCreate = await _invoiceRepository.CountAsync();
            // Create the Invoice with an existing ID
            _invoice.Id = 1L;

            // An entity with an existing ID cannot be created, so this API call must fail
            InvoiceDto _invoiceDto = _mapper.Map<InvoiceDto>(_invoice);
            var response = await _client.PostAsync("/api/invoices", TestUtil.ToJsonContent(_invoiceDto));

            // Validate the Invoice in the database
            var invoiceList = await _invoiceRepository.GetAllAsync();
            invoiceList.Count().Should().Be(databaseSizeBeforeCreate);
        }

        [Fact]
        public async Task CheckInvoiceNumberIsRequired()
        {
            var databaseSizeBeforeTest = await _invoiceRepository.CountAsync();

            // Set the field to null
            _invoice.InvoiceNumber = null;

            // Create the Invoice, which fails.
            InvoiceDto _invoiceDto = _mapper.Map<InvoiceDto>(_invoice);
            var response = await _client.PostAsync("/api/invoices", TestUtil.ToJsonContent(_invoiceDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            var invoiceList = await _invoiceRepository.GetAllAsync();
            invoiceList.Count().Should().Be(databaseSizeBeforeTest);
        }

        [Fact]
        public async Task CheckInvoiceDateIsRequired()
        {
            var databaseSizeBeforeTest = await _invoiceRepository.CountAsync();

            // Set the field to null
            _invoice.InvoiceDate = null;

            // Create the Invoice, which fails.
            InvoiceDto _invoiceDto = _mapper.Map<InvoiceDto>(_invoice);
            var response = await _client.PostAsync("/api/invoices", TestUtil.ToJsonContent(_invoiceDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            var invoiceList = await _invoiceRepository.GetAllAsync();
            invoiceList.Count().Should().Be(databaseSizeBeforeTest);
        }

        [Fact]
        public async Task CheckTotalAmountIsRequired()
        {
            var databaseSizeBeforeTest = await _invoiceRepository.CountAsync();

            // Set the field to null
            _invoice.TotalAmount = null;

            // Create the Invoice, which fails.
            InvoiceDto _invoiceDto = _mapper.Map<InvoiceDto>(_invoice);
            var response = await _client.PostAsync("/api/invoices", TestUtil.ToJsonContent(_invoiceDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            var invoiceList = await _invoiceRepository.GetAllAsync();
            invoiceList.Count().Should().Be(databaseSizeBeforeTest);
        }

        [Fact]
        public async Task CheckStatusIsRequired()
        {
            var databaseSizeBeforeTest = await _invoiceRepository.CountAsync();

            // Set the field to null
            _invoice.Status = null;

            // Create the Invoice, which fails.
            InvoiceDto _invoiceDto = _mapper.Map<InvoiceDto>(_invoice);
            var response = await _client.PostAsync("/api/invoices", TestUtil.ToJsonContent(_invoiceDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            var invoiceList = await _invoiceRepository.GetAllAsync();
            invoiceList.Count().Should().Be(databaseSizeBeforeTest);
        }

        [Fact]
        public async Task GetAllInvoices()
        {
            // Initialize the database
            await _invoiceRepository.CreateOrUpdateAsync(_invoice);
            await _invoiceRepository.SaveChangesAsync();

            // Get all the invoiceList
            var response = await _client.GetAsync("/api/invoices?sort=id,desc");
            response.StatusCode.Should().Be(HttpStatusCode.OK);

            var json = JToken.Parse(await response.Content.ReadAsStringAsync());
            json.SelectTokens("$.[*].id").Should().Contain(_invoice.Id);
            json.SelectTokens("$.[*].invoiceNumber").Should().Contain(DefaultInvoiceNumber);
            json.SelectTokens("$.[*].invoiceDate").Should().Contain(DefaultInvoiceDate);
            json.SelectTokens("$.[*].dueDate").Should().Contain(DefaultDueDate);
            json.SelectTokens("$.[*].totalAmount").Should().Contain(DefaultTotalAmount);
            json.SelectTokens("$.[*].status").Should().Contain(DefaultStatus.ToString());
        }

        [Fact]
        public async Task GetInvoice()
        {
            // Initialize the database
            await _invoiceRepository.CreateOrUpdateAsync(_invoice);
            await _invoiceRepository.SaveChangesAsync();

            // Get the invoice
            var response = await _client.GetAsync($"/api/invoices/{_invoice.Id}");
            response.StatusCode.Should().Be(HttpStatusCode.OK);

            var json = JToken.Parse(await response.Content.ReadAsStringAsync());
            json.SelectTokens("$.id").Should().Contain(_invoice.Id);
            json.SelectTokens("$.invoiceNumber").Should().Contain(DefaultInvoiceNumber);
            json.SelectTokens("$.invoiceDate").Should().Contain(DefaultInvoiceDate);
            json.SelectTokens("$.dueDate").Should().Contain(DefaultDueDate);
            json.SelectTokens("$.totalAmount").Should().Contain(DefaultTotalAmount);
            json.SelectTokens("$.status").Should().Contain(DefaultStatus.ToString());
        }

        [Fact]
        public async Task GetNonExistingInvoice()
        {
            var maxValue = 9999999L;
            var response = await _client.GetAsync("/api/invoices/" + maxValue);
            response.StatusCode.Should().Be(HttpStatusCode.NotFound);
        }

        [Fact]
        public async Task UpdateInvoice()
        {
            // Initialize the database
            await _invoiceRepository.CreateOrUpdateAsync(_invoice);
            await _invoiceRepository.SaveChangesAsync();
            var databaseSizeBeforeUpdate = await _invoiceRepository.CountAsync();

            // Update the invoice
            var updatedInvoice = await _invoiceRepository.QueryHelper().GetOneAsync(it => it.Id == _invoice.Id);
            // Disconnect from session so that the updates on updatedInvoice are not directly saved in db
            //TODO detach
            updatedInvoice.InvoiceNumber = UpdatedInvoiceNumber;
            updatedInvoice.InvoiceDate = UpdatedInvoiceDate;
            updatedInvoice.DueDate = UpdatedDueDate;
            updatedInvoice.TotalAmount = UpdatedTotalAmount;
            updatedInvoice.Status = UpdatedStatus;

            InvoiceDto updatedInvoiceDto = _mapper.Map<InvoiceDto>(updatedInvoice);
            var response = await _client.PutAsync($"/api/invoices/{_invoice.Id}", TestUtil.ToJsonContent(updatedInvoiceDto));
            response.StatusCode.Should().Be(HttpStatusCode.OK);

            // Validate the Invoice in the database
            var invoiceList = await _invoiceRepository.GetAllAsync();
            invoiceList.Count().Should().Be(databaseSizeBeforeUpdate);
            var testInvoice = invoiceList.Last();
            testInvoice.InvoiceNumber.Should().Be(UpdatedInvoiceNumber);
            testInvoice.InvoiceDate.Should().BeCloseTo(UpdatedInvoiceDate, 1.Milliseconds());
            testInvoice.DueDate.Should().BeCloseTo(UpdatedDueDate, 1.Milliseconds());
            testInvoice.TotalAmount.Should().Be(UpdatedTotalAmount);
            testInvoice.Status.Should().Be(UpdatedStatus);
        }

        [Fact]
        public async Task UpdateNonExistingInvoice()
        {
            var databaseSizeBeforeUpdate = await _invoiceRepository.CountAsync();

            // If the entity doesn't have an ID, it will throw BadRequestAlertException
            InvoiceDto _invoiceDto = _mapper.Map<InvoiceDto>(_invoice);
            var response = await _client.PutAsync("/api/invoices/1", TestUtil.ToJsonContent(_invoiceDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            // Validate the Invoice in the database
            var invoiceList = await _invoiceRepository.GetAllAsync();
            invoiceList.Count().Should().Be(databaseSizeBeforeUpdate);
        }

        [Fact]
        public async Task DeleteInvoice()
        {
            // Initialize the database
            await _invoiceRepository.CreateOrUpdateAsync(_invoice);
            await _invoiceRepository.SaveChangesAsync();
            var databaseSizeBeforeDelete = await _invoiceRepository.CountAsync();

            var response = await _client.DeleteAsync($"/api/invoices/{_invoice.Id}");
            response.StatusCode.Should().Be(HttpStatusCode.NoContent);

            // Validate the database is empty
            var invoiceList = await _invoiceRepository.GetAllAsync();
            invoiceList.Count().Should().Be(databaseSizeBeforeDelete - 1);
        }

        [Fact]
        public void EqualsVerifier()
        {
            TestUtil.EqualsVerifier(typeof(Invoice));
            var invoice1 = new Invoice
            {
                Id = 1L
            };
            var invoice2 = new Invoice
            {
                Id = invoice1.Id
            };
            invoice1.Should().Be(invoice2);
            invoice2.Id = 2L;
            invoice1.Should().NotBe(invoice2);
            invoice1.Id = 0L;
            invoice1.Should().NotBe(invoice2);
        }
    }
}
