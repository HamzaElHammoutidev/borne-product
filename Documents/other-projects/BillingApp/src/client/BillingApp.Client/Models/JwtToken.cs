using System.Text.Json.Serialization;

namespace BillingApp.Client.Models;

public class JwtToken
{
    [JsonPropertyName("id_token")]
    public string IdToken { get; set; }
}
