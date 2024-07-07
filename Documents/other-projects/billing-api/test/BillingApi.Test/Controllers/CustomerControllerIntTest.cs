
using AutoMapper;
using System;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Threading.Tasks;
using FluentAssertions;
using BillingApi.Infrastructure.Data;
using BillingApi.Domain.Entities;
using BillingApi.Domain.Repositories.Interfaces;
using BillingApi.Dto;
using BillingApi.Configuration.AutoMapper;
using BillingApi.Test.Setup;
using Microsoft.EntityFrameworkCore;
using Newtonsoft.Json.Linq;
using Xunit;

namespace BillingApi.Test.Controllers
{
    public class CustomersControllerIntTest
    {
        public CustomersControllerIntTest()
        {
            _factory = new AppWebApplicationFactory<TestStartup>().WithMockUser();
            _client = _factory.CreateClient();

            _customerRepository = _factory.GetRequiredService<ICustomerRepository>();

            var config = new MapperConfiguration(cfg =>
            {
                cfg.AddProfile(new AutoMapperProfile());
            });
            _mapper = config.CreateMapper();

            InitTest();
        }

        private const string DefaultName = "546c776b3e23f5f2ebdd3b03";
        private const string UpdatedName = "546c776b3e23f5f2ebdd3b0a";

        private const string DefaultEmail = "546c776b3e23f5f2ebdd3b03";
        private const string UpdatedEmail = "546c776b3e23f5f2ebdd3b0a";

        private const string DefaultPhoneNumber = "546c776b3e23f5f2ebdd3b03";
        private const string UpdatedPhoneNumber = "546c776b3e23f5f2ebdd3b0a";

        private const string DefaultAddress = "546c776b3e23f5f2ebdd3b03";
        private const string UpdatedAddress = "546c776b3e23f5f2ebdd3b0a";

        private readonly AppWebApplicationFactory<TestStartup> _factory;
        private readonly HttpClient _client;
        private readonly ICustomerRepository _customerRepository;

        private Customer _customer;

        private readonly IMapper _mapper;

        private Customer CreateEntity()
        {
            return new Customer
            {
                Name = DefaultName,
                Email = DefaultEmail,
                PhoneNumber = DefaultPhoneNumber,
                Address = DefaultAddress,
            };
        }

        private void InitTest()
        {
            _customer = CreateEntity();
        }

        [Fact]
        public async Task CreateCustomer()
        {
            var databaseSizeBeforeCreate = await _customerRepository.CountAsync();

            // Create the Customer
            CustomerDto _customerDto = _mapper.Map<CustomerDto>(_customer);
            var response = await _client.PostAsync("/api/customers", TestUtil.ToJsonContent(_customerDto));
            response.StatusCode.Should().Be(HttpStatusCode.Created);

            // Validate the Customer in the database
            var customerList = await _customerRepository.GetAllAsync();
            customerList.Count().Should().Be(databaseSizeBeforeCreate + 1);
            var testCustomer = customerList.Last();
            testCustomer.Name.Should().Be(DefaultName);
            testCustomer.Email.Should().Be(DefaultEmail);
            testCustomer.PhoneNumber.Should().Be(DefaultPhoneNumber);
            testCustomer.Address.Should().Be(DefaultAddress);
        }

        [Fact]
        public async Task CreateCustomerWithExistingId()
        {
            var databaseSizeBeforeCreate = await _customerRepository.CountAsync();
            // Create the Customer with an existing ID
            _customer.Id = 1L;

            // An entity with an existing ID cannot be created, so this API call must fail
            CustomerDto _customerDto = _mapper.Map<CustomerDto>(_customer);
            var response = await _client.PostAsync("/api/customers", TestUtil.ToJsonContent(_customerDto));

            // Validate the Customer in the database
            var customerList = await _customerRepository.GetAllAsync();
            customerList.Count().Should().Be(databaseSizeBeforeCreate);
        }

        [Fact]
        public async Task CheckNameIsRequired()
        {
            var databaseSizeBeforeTest = await _customerRepository.CountAsync();

            // Set the field to null
            _customer.Name = null;

            // Create the Customer, which fails.
            CustomerDto _customerDto = _mapper.Map<CustomerDto>(_customer);
            var response = await _client.PostAsync("/api/customers", TestUtil.ToJsonContent(_customerDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            var customerList = await _customerRepository.GetAllAsync();
            customerList.Count().Should().Be(databaseSizeBeforeTest);
        }

        [Fact]
        public async Task CheckEmailIsRequired()
        {
            var databaseSizeBeforeTest = await _customerRepository.CountAsync();

            // Set the field to null
            _customer.Email = null;

            // Create the Customer, which fails.
            CustomerDto _customerDto = _mapper.Map<CustomerDto>(_customer);
            var response = await _client.PostAsync("/api/customers", TestUtil.ToJsonContent(_customerDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            var customerList = await _customerRepository.GetAllAsync();
            customerList.Count().Should().Be(databaseSizeBeforeTest);
        }

        [Fact]
        public async Task GetAllCustomers()
        {
            // Initialize the database
            await _customerRepository.CreateOrUpdateAsync(_customer);
            await _customerRepository.SaveChangesAsync();

            // Get all the customerList
            var response = await _client.GetAsync("/api/customers?sort=id,desc");
            response.StatusCode.Should().Be(HttpStatusCode.OK);

            var json = JToken.Parse(await response.Content.ReadAsStringAsync());
            json.SelectTokens("$.[*].id").Should().Contain(_customer.Id);
            json.SelectTokens("$.[*].name").Should().Contain(DefaultName);
            json.SelectTokens("$.[*].email").Should().Contain(DefaultEmail);
            json.SelectTokens("$.[*].phoneNumber").Should().Contain(DefaultPhoneNumber);
            json.SelectTokens("$.[*].address").Should().Contain(DefaultAddress);
        }

        [Fact]
        public async Task GetCustomer()
        {
            // Initialize the database
            await _customerRepository.CreateOrUpdateAsync(_customer);
            await _customerRepository.SaveChangesAsync();

            // Get the customer
            var response = await _client.GetAsync($"/api/customers/{_customer.Id}");
            response.StatusCode.Should().Be(HttpStatusCode.OK);

            var json = JToken.Parse(await response.Content.ReadAsStringAsync());
            json.SelectTokens("$.id").Should().Contain(_customer.Id);
            json.SelectTokens("$.name").Should().Contain(DefaultName);
            json.SelectTokens("$.email").Should().Contain(DefaultEmail);
            json.SelectTokens("$.phoneNumber").Should().Contain(DefaultPhoneNumber);
            json.SelectTokens("$.address").Should().Contain(DefaultAddress);
        }

        [Fact]
        public async Task GetNonExistingCustomer()
        {
            var maxValue = 9999999L;
            var response = await _client.GetAsync("/api/customers/" + maxValue);
            response.StatusCode.Should().Be(HttpStatusCode.NotFound);
        }

        [Fact]
        public async Task UpdateCustomer()
        {
            // Initialize the database
            await _customerRepository.CreateOrUpdateAsync(_customer);
            await _customerRepository.SaveChangesAsync();
            var databaseSizeBeforeUpdate = await _customerRepository.CountAsync();

            // Update the customer
            var updatedCustomer = await _customerRepository.QueryHelper().GetOneAsync(it => it.Id == _customer.Id);
            // Disconnect from session so that the updates on updatedCustomer are not directly saved in db
            //TODO detach
            updatedCustomer.Name = UpdatedName;
            updatedCustomer.Email = UpdatedEmail;
            updatedCustomer.PhoneNumber = UpdatedPhoneNumber;
            updatedCustomer.Address = UpdatedAddress;

            CustomerDto updatedCustomerDto = _mapper.Map<CustomerDto>(updatedCustomer);
            var response = await _client.PutAsync($"/api/customers/{_customer.Id}", TestUtil.ToJsonContent(updatedCustomerDto));
            response.StatusCode.Should().Be(HttpStatusCode.OK);

            // Validate the Customer in the database
            var customerList = await _customerRepository.GetAllAsync();
            customerList.Count().Should().Be(databaseSizeBeforeUpdate);
            var testCustomer = customerList.Last();
            testCustomer.Name.Should().Be(UpdatedName);
            testCustomer.Email.Should().Be(UpdatedEmail);
            testCustomer.PhoneNumber.Should().Be(UpdatedPhoneNumber);
            testCustomer.Address.Should().Be(UpdatedAddress);
        }

        [Fact]
        public async Task UpdateNonExistingCustomer()
        {
            var databaseSizeBeforeUpdate = await _customerRepository.CountAsync();

            // If the entity doesn't have an ID, it will throw BadRequestAlertException
            CustomerDto _customerDto = _mapper.Map<CustomerDto>(_customer);
            var response = await _client.PutAsync("/api/customers/1", TestUtil.ToJsonContent(_customerDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            // Validate the Customer in the database
            var customerList = await _customerRepository.GetAllAsync();
            customerList.Count().Should().Be(databaseSizeBeforeUpdate);
        }

        [Fact]
        public async Task DeleteCustomer()
        {
            // Initialize the database
            await _customerRepository.CreateOrUpdateAsync(_customer);
            await _customerRepository.SaveChangesAsync();
            var databaseSizeBeforeDelete = await _customerRepository.CountAsync();

            var response = await _client.DeleteAsync($"/api/customers/{_customer.Id}");
            response.StatusCode.Should().Be(HttpStatusCode.NoContent);

            // Validate the database is empty
            var customerList = await _customerRepository.GetAllAsync();
            customerList.Count().Should().Be(databaseSizeBeforeDelete - 1);
        }

        [Fact]
        public void EqualsVerifier()
        {
            TestUtil.EqualsVerifier(typeof(Customer));
            var customer1 = new Customer
            {
                Id = 1L
            };
            var customer2 = new Customer
            {
                Id = customer1.Id
            };
            customer1.Should().Be(customer2);
            customer2.Id = 2L;
            customer1.Should().NotBe(customer2);
            customer1.Id = 0L;
            customer1.Should().NotBe(customer2);
        }
    }
}
