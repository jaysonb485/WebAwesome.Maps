using System.Text;
using System.Text.Json;
using WebAwesomeBlazor.Mapping.Google;

namespace WebAwesomeBlazor.Mapping.Services
{
    public class GooglePlacesWebService
    {
        private readonly HttpClient _http;
        private readonly GoogleMapsSettings _mapsSettings;

        public GooglePlacesWebService(HttpClient http, GoogleMapsSettings mapsSettings)
        {
            _http = http;
            _mapsSettings = mapsSettings;
        }

        public async Task<List<PlaceSuggestionDto>> GetPlaceSuggestionsAsync(
            string input,
            string sessionToken,
            LocationBias? locationBias = null
            )
        {
            if (string.IsNullOrWhiteSpace(input))
                return new List<PlaceSuggestionDto>();

            var request = new Dictionary<string, object>
            {
                ["input"] = input,
                ["languageCode"] = "en",
                ["sessionToken"] = sessionToken
            };

            if (!string.IsNullOrWhiteSpace(locationBias?.locationBiasString))
            {
                var biasObj = JsonSerializer.Deserialize<object>(locationBias.locationBiasString);
                request["locationBias"] = biasObj;
            }


            var httpRequest = new HttpRequestMessage(
                HttpMethod.Post,
                "https://places.googleapis.com/v1/places:autocomplete");

            httpRequest.Headers.Add("X-Goog-Api-Key", _mapsSettings.apiKey);
            httpRequest.Headers.Add("X-Goog-FieldMask", "suggestions.placePrediction.text.text,suggestions.placePrediction.placeId");

            var content =
                JsonSerializer.Serialize(request);

            httpRequest.Content = new StringContent(
                JsonSerializer.Serialize(request),
                Encoding.UTF8,
                "application/json");

            var response = await _http.SendAsync(httpRequest);
            response.EnsureSuccessStatusCode();

            var json = await response.Content.ReadAsStringAsync();

            var result = JsonSerializer.Deserialize<AutocompleteResponse>(json, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            return result?.Suggestions?
                .Select(s => new PlaceSuggestionDto
                {
                    PlaceId = s.PlacePrediction.PlaceId,
                    Description = s.PlacePrediction.Text.Text
                })
                .ToList()
                ?? new List<PlaceSuggestionDto>();



        }

        public async Task<GooglePlace> GetPlaceFromIdAsync(string PlaceId, string sessionToken)
        {


            var httpRequest = new HttpRequestMessage(
                HttpMethod.Get,
                $"https://places.googleapis.com/v1/places/{PlaceId}?key={_mapsSettings.apiKey}&sessionToken={sessionToken}");

            httpRequest.Headers.Add("X-Goog-Api-Key", _mapsSettings.apiKey);
            httpRequest.Headers.Add("X-Goog-FieldMask", "formattedAddress,addressComponents");

            var response = await _http.SendAsync(httpRequest);

            //response.EnsureSuccessStatusCode();
            var json = await response.Content.ReadAsStringAsync();

            var result = JsonSerializer.Deserialize<GooglePlace>(json, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            return result;
        }

    }

    public class AutocompleteResponse
    {
        public List<SuggestionWrapper> Suggestions { get; set; }
    }

    public class SuggestionWrapper
    {
        public PlacePrediction PlacePrediction { get; set; }
    }

    public class PlacePrediction
    {
        public string PlaceId { get; set; }
        public PredictionText Text { get; set; }
    }

    public class PredictionText
    {
        public string Text { get; set; }
    }

    public class PlaceSuggestionDto
    {
        public string PlaceId { get; set; }
        public string Description { get; set; }
    }

    public static class GoogleSessionToken
    {
        public static string NewToken() => Guid.NewGuid().ToString();
    }

    public class LocationBias
    {
        public string locationBiasString { get; private set; }

        public LocationBias(LocationCircle locationCircle)
        {

            var obj = new
            {
                circle = new
                {
                    center = new
                    {
                        latitude = locationCircle.Latitude,
                        longitude = locationCircle.Longitude
                    },
                    radius = locationCircle.Radius
                }
            };

            locationBiasString = JsonSerializer.Serialize(obj);

        }

        public LocationBias(LocationRectangle locationRectangle)
        {
            var obj = new
            {
                rectangle = new
                {
                    low = new
                    {
                        latitude = locationRectangle.LowLatitude,
                        longitude = locationRectangle.LowLongitude
                    },
                    high = new
                    {
                        latitude = locationRectangle.HighLatitude,
                        longitude = locationRectangle.HighLongitude
                    }
                }
            };

            locationBiasString = JsonSerializer.Serialize(obj);

        }
    }

    public class LocationCircle
    {
        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public double Radius { get; set; }
    }

    public class LocationRectangle
    {
        public double LowLatitude { get; set; }
        public double LowLongitude { get; set; }
        public double HighLatitude { get; set; }
        public double HighLongitude { get; set; }
    }



}
