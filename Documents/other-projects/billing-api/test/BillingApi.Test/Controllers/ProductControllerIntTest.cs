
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
    public class ProductsControllerIntTest
    {
        public ProductsControllerIntTest()
        {
            _factory = new AppWebApplicationFactory<TestStartup>().WithMockUser();
            _client = _factory.CreateClient();

            _productRepository = _factory.GetRequiredService<IProductRepository>();

            var config = new MapperConfiguration(cfg =>
            {
                cfg.AddProfile(new AutoMapperProfile());
            });
            _mapper = config.CreateMapper();

            InitTest();
        }

        private const string DefaultName = "546c776b3e23f5f2ebdd3b03";
        private const string UpdatedName = "546c776b3e23f5f2ebdd3b0a";

        private const string DefaultDescription = "546c776b3e23f5f2ebdd3b03";
        private const string UpdatedDescription = "546c776b3e23f5f2ebdd3b0a";

        private static readonly decimal DefaultPrice = 1M;
        private static readonly decimal UpdatedPrice = 2M;

        private readonly AppWebApplicationFactory<TestStartup> _factory;
        private readonly HttpClient _client;
        private readonly IProductRepository _productRepository;

        private Product _product;

        private readonly IMapper _mapper;

        private Product CreateEntity()
        {
            return new Product
            {
                Name = DefaultName,
                Description = DefaultDescription,
                Price = DefaultPrice,
            };
        }

        private void InitTest()
        {
            _product = CreateEntity();
        }

        [Fact]
        public async Task CreateProduct()
        {
            var databaseSizeBeforeCreate = await _productRepository.CountAsync();

            // Create the Product
            ProductDto _productDto = _mapper.Map<ProductDto>(_product);
            var response = await _client.PostAsync("/api/products", TestUtil.ToJsonContent(_productDto));
            response.StatusCode.Should().Be(HttpStatusCode.Created);

            // Validate the Product in the database
            var productList = await _productRepository.GetAllAsync();
            productList.Count().Should().Be(databaseSizeBeforeCreate + 1);
            var testProduct = productList.Last();
            testProduct.Name.Should().Be(DefaultName);
            testProduct.Description.Should().Be(DefaultDescription);
            testProduct.Price.Should().Be(DefaultPrice);
        }

        [Fact]
        public async Task CreateProductWithExistingId()
        {
            var databaseSizeBeforeCreate = await _productRepository.CountAsync();
            // Create the Product with an existing ID
            _product.Id = 1L;

            // An entity with an existing ID cannot be created, so this API call must fail
            ProductDto _productDto = _mapper.Map<ProductDto>(_product);
            var response = await _client.PostAsync("/api/products", TestUtil.ToJsonContent(_productDto));

            // Validate the Product in the database
            var productList = await _productRepository.GetAllAsync();
            productList.Count().Should().Be(databaseSizeBeforeCreate);
        }

        [Fact]
        public async Task CheckNameIsRequired()
        {
            var databaseSizeBeforeTest = await _productRepository.CountAsync();

            // Set the field to null
            _product.Name = null;

            // Create the Product, which fails.
            ProductDto _productDto = _mapper.Map<ProductDto>(_product);
            var response = await _client.PostAsync("/api/products", TestUtil.ToJsonContent(_productDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            var productList = await _productRepository.GetAllAsync();
            productList.Count().Should().Be(databaseSizeBeforeTest);
        }

        [Fact]
        public async Task CheckPriceIsRequired()
        {
            var databaseSizeBeforeTest = await _productRepository.CountAsync();

            // Set the field to null
            _product.Price = null;

            // Create the Product, which fails.
            ProductDto _productDto = _mapper.Map<ProductDto>(_product);
            var response = await _client.PostAsync("/api/products", TestUtil.ToJsonContent(_productDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            var productList = await _productRepository.GetAllAsync();
            productList.Count().Should().Be(databaseSizeBeforeTest);
        }

        [Fact]
        public async Task GetAllProducts()
        {
            // Initialize the database
            await _productRepository.CreateOrUpdateAsync(_product);
            await _productRepository.SaveChangesAsync();

            // Get all the productList
            var response = await _client.GetAsync("/api/products?sort=id,desc");
            response.StatusCode.Should().Be(HttpStatusCode.OK);

            var json = JToken.Parse(await response.Content.ReadAsStringAsync());
            json.SelectTokens("$.[*].id").Should().Contain(_product.Id);
            json.SelectTokens("$.[*].name").Should().Contain(DefaultName);
            json.SelectTokens("$.[*].description").Should().Contain(DefaultDescription);
            json.SelectTokens("$.[*].price").Should().Contain(DefaultPrice);
        }

        [Fact]
        public async Task GetProduct()
        {
            // Initialize the database
            await _productRepository.CreateOrUpdateAsync(_product);
            await _productRepository.SaveChangesAsync();

            // Get the product
            var response = await _client.GetAsync($"/api/products/{_product.Id}");
            response.StatusCode.Should().Be(HttpStatusCode.OK);

            var json = JToken.Parse(await response.Content.ReadAsStringAsync());
            json.SelectTokens("$.id").Should().Contain(_product.Id);
            json.SelectTokens("$.name").Should().Contain(DefaultName);
            json.SelectTokens("$.description").Should().Contain(DefaultDescription);
            json.SelectTokens("$.price").Should().Contain(DefaultPrice);
        }

        [Fact]
        public async Task GetNonExistingProduct()
        {
            var maxValue = 9999999L;
            var response = await _client.GetAsync("/api/products/" + maxValue);
            response.StatusCode.Should().Be(HttpStatusCode.NotFound);
        }

        [Fact]
        public async Task UpdateProduct()
        {
            // Initialize the database
            await _productRepository.CreateOrUpdateAsync(_product);
            await _productRepository.SaveChangesAsync();
            var databaseSizeBeforeUpdate = await _productRepository.CountAsync();

            // Update the product
            var updatedProduct = await _productRepository.QueryHelper().GetOneAsync(it => it.Id == _product.Id);
            // Disconnect from session so that the updates on updatedProduct are not directly saved in db
            //TODO detach
            updatedProduct.Name = UpdatedName;
            updatedProduct.Description = UpdatedDescription;
            updatedProduct.Price = UpdatedPrice;

            ProductDto updatedProductDto = _mapper.Map<ProductDto>(updatedProduct);
            var response = await _client.PutAsync($"/api/products/{_product.Id}", TestUtil.ToJsonContent(updatedProductDto));
            response.StatusCode.Should().Be(HttpStatusCode.OK);

            // Validate the Product in the database
            var productList = await _productRepository.GetAllAsync();
            productList.Count().Should().Be(databaseSizeBeforeUpdate);
            var testProduct = productList.Last();
            testProduct.Name.Should().Be(UpdatedName);
            testProduct.Description.Should().Be(UpdatedDescription);
            testProduct.Price.Should().Be(UpdatedPrice);
        }

        [Fact]
        public async Task UpdateNonExistingProduct()
        {
            var databaseSizeBeforeUpdate = await _productRepository.CountAsync();

            // If the entity doesn't have an ID, it will throw BadRequestAlertException
            ProductDto _productDto = _mapper.Map<ProductDto>(_product);
            var response = await _client.PutAsync("/api/products/1", TestUtil.ToJsonContent(_productDto));
            response.StatusCode.Should().Be(HttpStatusCode.BadRequest);

            // Validate the Product in the database
            var productList = await _productRepository.GetAllAsync();
            productList.Count().Should().Be(databaseSizeBeforeUpdate);
        }

        [Fact]
        public async Task DeleteProduct()
        {
            // Initialize the database
            await _productRepository.CreateOrUpdateAsync(_product);
            await _productRepository.SaveChangesAsync();
            var databaseSizeBeforeDelete = await _productRepository.CountAsync();

            var response = await _client.DeleteAsync($"/api/products/{_product.Id}");
            response.StatusCode.Should().Be(HttpStatusCode.NoContent);

            // Validate the database is empty
            var productList = await _productRepository.GetAllAsync();
            productList.Count().Should().Be(databaseSizeBeforeDelete - 1);
        }

        [Fact]
        public void EqualsVerifier()
        {
            TestUtil.EqualsVerifier(typeof(Product));
            var product1 = new Product
            {
                Id = 1L
            };
            var product2 = new Product
            {
                Id = product1.Id
            };
            product1.Should().Be(product2);
            product2.Id = 2L;
            product1.Should().NotBe(product2);
            product1.Id = 0L;
            product1.Should().NotBe(product2);
        }
    }
}
