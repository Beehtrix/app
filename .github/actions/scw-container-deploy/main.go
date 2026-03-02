package main

import (
	"encoding/json"
	"fmt"
	"os"
	"time"

	"github.com/scaleway/scaleway-sdk-go/api/container/v1beta1"
	"github.com/scaleway/scaleway-sdk-go/api/secret/v1beta1"
	"github.com/scaleway/scaleway-sdk-go/scw"
)

func main() {
	regionStr := os.Getenv("INPUT_REGION")
	projectID := os.Getenv("INPUT_PROJECT_ID")
	containerID := os.Getenv("INPUT_CONTAINER_ID")
	accessKey := os.Getenv("INPUT_ACCESS_KEY")
	secretKey := os.Getenv("INPUT_SECRET_KEY")
	imageName := os.Getenv("INPUT_IMAGE_NAME")
	envVarsRaw := os.Getenv("INPUT_ENV_VARS")
	secretsRaw := os.Getenv("INPUT_SECRETS")

	if regionStr == "" || projectID == "" || containerID == "" || accessKey == "" || secretKey == "" || imageName == "" {
		fmt.Println("Missing required inputs. Please verify region, project_id, container_id, access_key, secret_key, and image_name are set.")
		os.Exit(1)
	}

	region, err := scw.ParseRegion(regionStr)
	if err != nil {
		fmt.Printf("Invalid region %s: %v\n", regionStr, err)
		os.Exit(1)
	}

	var envVars map[string]string
	if envVarsRaw != "" {
		if err := json.Unmarshal([]byte(envVarsRaw), &envVars); err != nil {
			fmt.Printf("Failed to parse env_vars JSON: %v\n", err)
			os.Exit(1)
		}
	} else {
		envVars = make(map[string]string)
	}

	var secretsMapping map[string]string
	if secretsRaw != "" {
		if err := json.Unmarshal([]byte(secretsRaw), &secretsMapping); err != nil {
			fmt.Printf("Failed to parse secrets JSON: %v\n", err)
			os.Exit(1)
		}
	} else {
		secretsMapping = make(map[string]string)
	}

	client, err := scw.NewClient(
		scw.WithAuth(accessKey, secretKey),
		scw.WithDefaultProjectID(projectID),
		scw.WithDefaultRegion(region),
	)
	if err != nil {
		fmt.Printf("Failed to create Scaleway client: %v\n", err)
		os.Exit(1)
	}

	secretAPI := secret.NewAPI(client)
	containerAPI := container.NewAPI(client)

	fmt.Printf("Resolving %d secrets from Secret Manager...\n", len(secretsMapping))
	var secretEnvVars []*container.SecretHashedValue

	for envKey, secretIDOrPath := range secretsMapping {
		fmt.Printf("  Fetching secret for %s (ref: %s)...\n", envKey, secretIDOrPath)
		
		// Attempt to access secret version
		accessResp, err := secretAPI.AccessSecretVersion(&secret.AccessSecretVersionRequest{
			Region:   region,
			SecretID: secretIDOrPath,
			Revision: "latest",
		})
		
		if err != nil {
			fmt.Printf("Error fetching secret %s for %s: %v\n", secretIDOrPath, envKey, err)
			os.Exit(1)
		}

		secretValue := string(accessResp.Data)
		secretEnvVars = append(secretEnvVars, &container.SecretHashedValue{
			Key:   envKey,
			Value: &secretValue,
		})
	}

	fmt.Println("Updating container configuration...")
	_, err = containerAPI.UpdateContainer(&container.UpdateContainerRequest{
		Region:                     region,
		ContainerID:                containerID,
		RegistryImage:              scw.StringPtr(imageName),
		EnvironmentVariables:       &envVars,
		SecretEnvironmentVariables: secretEnvVars,
	})
	if err != nil {
		fmt.Printf("Failed to update container: %v\n", err)
		os.Exit(1)
	}

	fmt.Println("Deploying container...")
	_, err = containerAPI.DeployContainer(&container.DeployContainerRequest{
		Region:      region,
		ContainerID: containerID,
	})
	if err != nil {
		fmt.Printf("Failed to deploy container: %v\n", err)
		os.Exit(1)
	}

	fmt.Println("Deploy triggered successfully. Checking status...")
	time.Sleep(2 * time.Second)

	maxRetries := 30
	retries := 0
	for retries < maxRetries {
		cont, err := containerAPI.GetContainer(&container.GetContainerRequest{
			Region:      region,
			ContainerID: containerID,
		})
		if err != nil {
			fmt.Printf("Error checking container status: %v\n", err)
			time.Sleep(5 * time.Second)
			retries++
			continue
		}

		status := cont.Status
		if status == container.ContainerStatusCreated || status == container.ContainerStatusPending || status == container.ContainerStatusLocked {
			fmt.Printf("Waiting for deploy... (%s)\n", status)
			time.Sleep(5 * time.Second)
			retries++
		} else if status == container.ContainerStatusReady {
			fmt.Println("Container deployed and ready!")
			break
		} else if status == container.ContainerStatusError {
			errMsg := "Unknown error"
			if cont.ErrorMessage != nil {
				errMsg = *cont.ErrorMessage
			}
			fmt.Printf("Container deploy failed. Status: %s. Reason: %s\n", status, errMsg)
			os.Exit(1)
		} else {
			fmt.Printf("Container reached state: %s\n", status)
			break
		}
	}
}
