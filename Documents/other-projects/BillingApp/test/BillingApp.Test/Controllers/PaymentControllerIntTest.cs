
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
    public class PaymentsControllerIntTest
    {
        public PaymentsControllerIntTest()
        {
            _factory = new AppWebApplicationFactory<TestStartup>().WithMockUser();
            _client = _factory.CreateClient();

            _paymentRepository = _factory.GetRequiredService<IPaymentRepository>();

            var config = new MapperConfiguration(cfg =>
            {
                cfg.AddProfile(new AutoMapperProfile());
            });
            _mapper = config.CreateMapper();

            InitTest();
        }

        private static readonly DateTime DefaultPaymentDate = DateTime.UnixEpoch;
        private static readonly DateTime UpdatedPaymentDate = DateTime.UtcNow;

        private static readonly decimal DefaultAmount = 1M;
        private static readonly decimal UpdatedAmount = 2M;

        private const PaymentMethod DefaultPaymentMethod = PaymentMethod.DEBIT_CARD;
        private const PaymentMethod UpdatedPaymentMethod = PaymentMethod.DEBIT_CARD;

        private readonly AppWebApplicationFactory<TestStartup> _factory;
        private readonly HttpClient _client;
        private readonly IPaymentRepository _paymentRepository;

        private Payment _payment;

        private readonly IMapper _mapper;

        private Payment CreateEntity()
        {
            return new Payment
            {
                PaymentDate = DefaultPaymentDate,
                Amount = DefaultAmount,
                PaymentMethod = DefaultPaymentMethod,
            };
        }

        private void InitTest()
        {
            _payment = CreateEntity();
        }

        [Fact]
        public async Task CreatePayment()
        {
            var databaseSizeBeforeCreate = await _paymentRepository.CountAsync();

            // Create the Payment
            PaymentDto _paymentDto = _mapper.Map<PaymentDto>(_payment);
            var response = await _client.PostAsync("/api/payments", TestUtil.ToJsonContent(_paymentDto));
            response.StatusCode.Should().Be(HttpStatusCode.Created);

            // Validate the Payment in the database
            var paymentList = await _paymentRepository.GetAllAsync();
            paymentList.Count().Should().Be(databaseSizeBeforeCreate + 1);
            var testPayment = paymentList.Last();
            testPayment.PaymentDate.Should().Be(DefaultPaymentDate);
            testPayment.Amount.Should().Be(DefaultAmount);
            testPayment.PaymentMethod.Should().Be(DefaultPaymentMethod);
        }

        [Fact]
        public async Task CreatePaymentWithExistingId()
        {
            var databaseSizeBeforeCreate = await _paymentRepository.CountAsync();
            // Create the Payment with an existing ID
            _payment.Id = 1L;

            // An entity with an existing ID cannot be created, so this API call must fail
            PaymentDto _paymentDto = _mapper.Map<PaymentDto>(_payment);
            var response = await _client.PostAsync("/api/payments", TestUtil.ToJsonContent(_paymentDto));

            // Validate the Payment in the database
            var paymentList = await _paymentRepository.GetAllAsync();
            paymentList.Count().Should().Be(databaseSizeBeforeCreate);
        }

        [Fact]
        public async Task CheckPaymentDateIsRequired()
        {
            var databaseSizeBeforeTest = await _paymentRepository.CountAsync();

            // Set the field to null
            _payment.PaymentDate = null;

            // Create the Payment, which fails.
            PaymentDto _paymentDto = _mapper.Map<PaymentDto>(_payment);
            var response = await _client.PostAsync("/api/payments", TestUtil.ToJsonContent(_paymentDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            var paymentList = await _paymentRepository.GetAllAsync();
            paymentList.Count().Should().Be(databaseSizeBeforeTest);
        }

        [Fact]
        public async Task CheckAmountIsRequired()
        {
            var databaseSizeBeforeTest = await _paymentRepository.CountAsync();

            // Set the field to null
            _payment.Amount = null;

            // Create the Payment, which fails.
            PaymentDto _paymentDto = _mapper.Map<PaymentDto>(_payment);
            var response = await _client.PostAsync("/api/payments", TestUtil.ToJsonContent(_paymentDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            var paymentList = await _paymentRepository.GetAllAsync();
            paymentList.Count().Should().Be(databaseSizeBeforeTest);
        }

        [Fact]
        public async Task CheckPaymentMethodIsRequired()
        {
            var databaseSizeBeforeTest = await _paymentRepository.CountAsync();

            // Set the field to null
            _payment.PaymentMethod = null;

            // Create the Payment, which fails.
            PaymentDto _paymentDto = _mapper.Map<PaymentDto>(_payment);
            var response = await _client.PostAsync("/api/payments", TestUtil.ToJsonContent(_paymentDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            var paymentList = await _paymentRepository.GetAllAsync();
            paymentList.Count().Should().Be(databaseSizeBeforeTest);
        }

        [Fact]
        public async Task GetAllPayments()
        {
            // Initialize the database
            await _paymentRepository.CreateOrUpdateAsync(_payment);
            await _paymentRepository.SaveChangesAsync();

            // Get all the paymentList
            var response = await _client.GetAsync("/api/payments?sort=id,desc");
            response.StatusCode.Should().Be(HttpStatusCode.OK);

            var json = JToken.Parse(await response.Content.ReadAsStringAsync());
            json.SelectTokens("$.[*].id").Should().Contain(_payment.Id);
            json.SelectTokens("$.[*].paymentDate").Should().Contain(DefaultPaymentDate);
            json.SelectTokens("$.[*].amount").Should().Contain(DefaultAmount);
            json.SelectTokens("$.[*].paymentMethod").Should().Contain(DefaultPaymentMethod.ToString());
        }

        [Fact]
        public async Task GetPayment()
        {
            // Initialize the database
            await _paymentRepository.CreateOrUpdateAsync(_payment);
            await _paymentRepository.SaveChangesAsync();

            // Get the payment
            var response = await _client.GetAsync($"/api/payments/{_payment.Id}");
            response.StatusCode.Should().Be(HttpStatusCode.OK);

            var json = JToken.Parse(await response.Content.ReadAsStringAsync());
            json.SelectTokens("$.id").Should().Contain(_payment.Id);
            json.SelectTokens("$.paymentDate").Should().Contain(DefaultPaymentDate);
            json.SelectTokens("$.amount").Should().Contain(DefaultAmount);
            json.SelectTokens("$.paymentMethod").Should().Contain(DefaultPaymentMethod.ToString());
        }

        [Fact]
        public async Task GetNonExistingPayment()
        {
            var maxValue = 9999999L;
            var response = await _client.GetAsync("/api/payments/" + maxValue);
            response.StatusCode.Should().Be(HttpStatusCode.NotFound);
        }

        [Fact]
        public async Task UpdatePayment()
        {
            // Initialize the database
            await _paymentRepository.CreateOrUpdateAsync(_payment);
            await _paymentRepository.SaveChangesAsync();
            var databaseSizeBeforeUpdate = await _paymentRepository.CountAsync();

            // Update the payment
            var updatedPayment = await _paymentRepository.QueryHelper().GetOneAsync(it => it.Id == _payment.Id);
            // Disconnect from session so that the updates on updatedPayment are not directly saved in db
            //TODO detach
            updatedPayment.PaymentDate = UpdatedPaymentDate;
            updatedPayment.Amount = UpdatedAmount;
            updatedPayment.PaymentMethod = UpdatedPaymentMethod;

            PaymentDto updatedPaymentDto = _mapper.Map<PaymentDto>(updatedPayment);
            var response = await _client.PutAsync($"/api/payments/{_payment.Id}", TestUtil.ToJsonContent(updatedPaymentDto));
            response.StatusCode.Should().Be(HttpStatusCode.OK);

            // Validate the Payment in the database
            var paymentList = await _paymentRepository.GetAllAsync();
            paymentList.Count().Should().Be(databaseSizeBeforeUpdate);
            var testPayment = paymentList.Last();
            testPayment.PaymentDate.Should().BeCloseTo(UpdatedPaymentDate, 1.Milliseconds());
            testPayment.Amount.Should().Be(UpdatedAmount);
            testPayment.PaymentMethod.Should().Be(UpdatedPaymentMethod);
        }

        [Fact]
        public async Task UpdateNonExistingPayment()
        {
            var databaseSizeBeforeUpdate = await _paymentRepository.CountAsync();

            // If the entity doesn't have an ID, it will throw BadRequestAlertException
            PaymentDto _paymentDto = _mapper.Map<PaymentDto>(_payment);
            var response = await _client.PutAsync("/api/payments/1", TestUtil.ToJsonContent(_paymentDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            // Validate the Payment in the database
            var paymentList = await _paymentRepository.GetAllAsync();
            paymentList.Count().Should().Be(databaseSizeBeforeUpdate);
        }

        [Fact]
        public async Task DeletePayment()
        {
            // Initialize the database
            await _paymentRepository.CreateOrUpdateAsync(_payment);
            await _paymentRepository.SaveChangesAsync();
            var databaseSizeBeforeDelete = await _paymentRepository.CountAsync();

            var response = await _client.DeleteAsync($"/api/payments/{_payment.Id}");
            response.StatusCode.Should().Be(HttpStatusCode.NoContent);

            // Validate the database is empty
            var paymentList = await _paymentRepository.GetAllAsync();
            paymentList.Count().Should().Be(databaseSizeBeforeDelete - 1);
        }

        [Fact]
        public void EqualsVerifier()
        {
            TestUtil.EqualsVerifier(typeof(Payment));
            var payment1 = new Payment
            {
                Id = 1L
            };
            var payment2 = new Payment
            {
                Id = payment1.Id
            };
            payment1.Should().Be(payment2);
            payment2.Id = 2L;
            payment1.Should().NotBe(payment2);
            payment1.Id = 0L;
            payment1.Should().NotBe(payment2);
        }
    }
}
