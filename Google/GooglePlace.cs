using System.Text.Json.Serialization;

namespace WebAwesomeBlazor.Mapping.Google
{

    public class GooglePlace
    {
        public string FormattedAddress { get; set; } = default!;
        public List<AddressComponent> AddressComponents { get; set; } = default!;

        public string GetAddressComponent(string type, bool shortText = false)
        {
            var component = AddressComponents?.FirstOrDefault(ac => ac.Types.Contains(type));
            return (shortText ? component?.ShortName : component?.LongName) ?? string.Empty;
        }
    }

    public class AddressComponent
    {
        [JsonPropertyName("longText")]
        public string LongName { get; set; }

        [JsonPropertyName("shortText")]
        public string ShortName { get; set; }

        [JsonPropertyName("types")]
        public List<string> Types { get; set; }
    }

}
