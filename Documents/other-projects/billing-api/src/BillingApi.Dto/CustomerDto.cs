using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace BillingApi.Dto
{

    public class CustomerDto
    {
        public long? Id { get; set; }
        [Required]
        public string Name { get; set; }
        [Required]
        public string Email { get; set; }
        public string? PhoneNumber { get; set; }
        public string? Address { get; set; }

        // jhipster-needle-dto-add-field - JHipster will add fields here, do not remove
    }
}
